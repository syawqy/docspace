class DocumentChannel < ApplicationCable::Channel
  def subscribed
    @document = Document.find(params[:document_id])
    stream_from "document_#{params[:document_id]}"
    
    # Broadcast user joined
    broadcast_to_document({
      type: "user_joined",
      user_id: current_user.id,
      user_name: current_user.name,
      user_color: generate_color(current_user.id)
    })
  end
  
  def unsubscribed
    # Broadcast user left
    broadcast_to_document({
      type: "user_left",
      user_id: current_user.id,
      user_name: current_user.name
    })
  end
  
  def receive(data)
    case data["type"]
    when "cursor_update"
      broadcast_to_document({
        type: "cursor_update",
        user_id: current_user.id,
        user_name: current_user.name,
        user_color: generate_color(current_user.id),
        position: data["position"],
        selection: data["selection"]
      })
    when "content_update"
      # Update document in background
      DocumentUpdateJob.perform_later(
        @document.id,
        data["content"],
        current_user.id
      )
      
      broadcast_to_document({
        type: "content_update",
        user_id: current_user.id,
        user_name: current_user.name,
        content: data["content"],
        timestamp: Time.current
      })
    end
  end
  
  private
  
  def broadcast_to_document(data)
    ActionCable.server.broadcast("document_#{params[:document_id]}", data)
  end
  
  def generate_color(user_id)
    colors = %w[#FF6B6B #4ECDC4 #45B7D1 #96CEB4 #FFEAA7 #DDA0DD #98D8C8 #F7DC6F]
    colors[user_id % colors.size]
  end
end
