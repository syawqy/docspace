import { Controller } from "@hotwired/stimulus"
import { createConsumer } from "@rails/actioncable"

export default class extends Controller {
  static targets = ["content", "cursors", "status", "collaborators"]
  static values = { 
    documentId: Number,
    userId: Number,
    userName: String
  }
  
  connect() {
    this.setupActionCable()
    this.setupEditor()
    this.cursors = new Map()
    this.saveTimeout = null
  }
  
  disconnect() {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
  }
  
  setupActionCable() {
    const consumer = createConsumer()
    this.subscription = consumer.subscriptions.create(
      { channel: "DocumentChannel", document_id: this.documentIdValue },
      {
        received: (data) => this.handleReceived(data)
      }
    )
  }
  
  setupEditor() {
    if (!this.hasContentTarget) return
    
    this.contentTarget.addEventListener("input", () => this.onContentChange())
    this.contentTarget.addEventListener("keyup", () => this.onCursorChange())
    this.contentTarget.addEventListener("click", () => this.onCursorChange())
    this.contentTarget.addEventListener("select", () => this.onCursorChange())
  }
  
  handleReceived(data) {
    switch(data.type) {
      case "cursor_update":
        this.updateRemoteCursor(data)
        break
      case "content_update":
        this.updateRemoteContent(data)
        break
      case "user_joined":
        this.addCollaborator(data)
        break
      case "user_left":
        this.removeCollaborator(data)
        break
    }
  }
  
  onContentChange() {
    // Save status
    if (this.hasStatusTarget) {
      this.statusTarget.textContent = "Saving..."
    }
    
    // Auto-save with debounce
    clearTimeout(this.saveTimeout)
    this.saveTimeout = setTimeout(() => {
      this.saveDocument()
    }, 1000)
    
    // Broadcast content change
    if (this.subscription) {
      this.subscription.send({
        type: "content_update",
        content: this.contentTarget.innerHTML
      })
    }
  }
  
  onCursorChange() {
    const selection = window.getSelection()
    if (!selection.rangeCount) return
    
    const range = selection.getRangeAt(0)
    const position = {
      start: this.getTextOffset(this.contentTarget, range.startContainer, range.startOffset),
      end: this.getTextOffset(this.contentTarget, range.endContainer, range.endOffset)
    }
    
    if (this.subscription) {
      this.subscription.send({
        type: "cursor_update",
        position: position
      })
    }
  }
  
  getTextOffset(root, node, offset) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let currentOffset = 0
    
    while (walker.nextNode()) {
      if (walker.currentNode === node) {
        return currentOffset + offset
      }
      currentOffset += walker.currentNode.textContent.length
    }
    
    return currentOffset
  }
  
  updateRemoteCursor(data) {
    if (data.user_id === this.userIdValue) return
    
    let cursor = this.cursors.get(data.user_id)
    if (!cursor) {
      cursor = this.createCursorElement(data)
      this.cursors.set(data.user_id, cursor)
      if (this.hasCursorsTarget) {
        this.cursorsTarget.appendChild(cursor)
      }
    }
    
    // Update cursor position
    this.positionCursor(cursor, data.position)
  }
  
  createCursorElement(data) {
    const cursor = document.createElement("div")
    cursor.className = "remote-cursor"
    cursor.innerHTML = `
      <div class="cursor-flag" style="background-color: ${data.user_color}">
        ${data.user_name}
      </div>
      <div class="cursor-line" style="background-color: ${data.user_color}"></div>
    `
    cursor.style.position = "absolute"
    cursor.style.pointerEvents = "none"
    cursor.style.zIndex = 1000
    return cursor
  }
  
  positionCursor(cursor, position) {
    // Simple positioning - in production, use a proper text offset to position mapping
    const rect = this.contentTarget.getBoundingClientRect()
    cursor.style.left = `${rect.left + (position.start % 50) * 8}px`
    cursor.style.top = `${rect.top + Math.floor(position.start / 50) * 20}px`
  }
  
  updateRemoteContent(data) {
    if (data.user_id === this.userIdValue) return
    
    // Update content if not currently editing
    if (document.activeElement !== this.contentTarget) {
      this.contentTarget.innerHTML = data.content
    }
  }
  
  addCollaborator(data) {
    if (data.user_id === this.userIdValue) return
    
    if (this.hasCollaboratorsTarget) {
      const existing = this.collaboratorsTarget.querySelector(`[data-user-id="${data.user_id}"]`)
      if (!existing) {
        const badge = document.createElement("div")
        badge.className = "collaborator-badge"
        badge.dataset.userId = data.user_id
        badge.style.backgroundColor = data.user_color
        badge.textContent = data.user_name.charAt(0).toUpperCase()
        badge.title = data.user_name
        this.collaboratorsTarget.appendChild(badge)
      }
    }
  }
  
  removeCollaborator(data) {
    if (this.hasCollaboratorsTarget) {
      const badge = this.collaboratorsTarget.querySelector(`[data-user-id="${data.user_id}"]`)
      if (badge) badge.remove()
    }
    
    // Remove cursor
    const cursor = this.cursors.get(data.user_id)
    if (cursor) {
      cursor.remove()
      this.cursors.delete(data.user_id)
    }
  }
  
  async saveDocument() {
    return this._doSave()
  }
  
  async saveNow() {
    clearTimeout(this.saveTimeout)
    return this._doSave()
  }
  
  async _doSave() {
    try {
      const response = await fetch(`/documents/${this.documentIdValue}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": document.querySelector('meta[name="csrf-token"]').content
        },
        body: JSON.stringify({
          document: {
            body: this.contentTarget.innerHTML
          }
        })
      })
      
      if (response.ok) {
        if (this.hasStatusTarget) {
          this.statusTarget.textContent = "Saved"
        }
        return true
      }
      return false
    } catch (error) {
      console.error("Save failed:", error)
      if (this.hasStatusTarget) {
        this.statusTarget.textContent = "Save failed"
      }
      return false
    }
  }
  
  share() {
    const modal = document.getElementById("share-modal")
    if (modal) {
      modal.classList.remove("hidden")
    }
  }
  
  contentChanged() {
    // Alias for onContentChange used by Stimulus data-action
    this.onContentChange()
  }
  
  titleChanged() {
    // Trigger save when title changes
    this.onContentChange()
  }
  
  // Formatting commands
  bold() {
    document.execCommand("bold")
    this.contentTarget.focus()
  }
  
  italic() {
    document.execCommand("italic")
    this.contentTarget.focus()
  }
  
  underline() {
    document.execCommand("underline")
    this.contentTarget.focus()
  }
  
  heading() {
    document.execCommand("formatBlock", false, "<h2>")
    this.contentTarget.focus()
  }
  
  list() {
    document.execCommand("insertUnorderedList")
    this.contentTarget.focus()
  }
  
  handleKeydown(event) {
    if (event.metaKey || event.ctrlKey) {
      switch(event.key) {
        case "b":
          event.preventDefault()
          this.bold()
          break
        case "i":
          event.preventDefault()
          this.italic()
          break
        case "u":
          event.preventDefault()
          this.underline()
          break
      }
    }
  }
}
