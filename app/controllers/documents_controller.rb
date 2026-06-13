class DocumentsController < ApplicationController
  before_action :require_login, except: [:show_shared]
  before_action :set_document, only: [:show, :edit, :update, :destroy, :toggle_share, :export_pdf, :export_docx]
  
  def index
    @documents = current_user.documents.recent
    @shared_documents = Document.joins(:document_versions)
                               .where(document_versions: { user_id: current_user.id })
                               .where.not(user_id: current_user.id)
                               .distinct
                               .recent
  end
  
  def show
    @versions = @document.document_versions.recent.limit(10)
  end
  
  def show_shared
    @document = Document.find_by(id: params[:id], share_token: params[:token])
    
    if @document&.share_enabled?
      @versions = @document.document_versions.recent.limit(10)
      render :show
    else
      redirect_to root_path, alert: "Document not found or sharing is disabled"
    end
  end
  
  def new
    @document = current_user.documents.build
  end
  
  def create
    @document = current_user.documents.build(document_params)
    @document.last_edited_by = current_user.name
    if @document.save
      redirect_to @document, notice: "Document created!"
    else
      render :new, status: :unprocessable_entity
    end
  end
  
  def edit
  end
  
  def update
    @document.last_edited_by = current_user.name
    if @document.update(document_params)
      respond_to do |format|
        format.html { redirect_to @document, notice: "Document saved!" }
        format.json { render json: { status: :ok, updated_at: @document.updated_at } }
      end
    else
      respond_to do |format|
        format.html { render :edit, status: :unprocessable_entity }
        format.json { render json: { status: :error, errors: @document.errors.full_messages } }
      end
    end
  end
  
  def destroy
    @document.destroy
    redirect_to documents_path, notice: "Document deleted!"
  end
  
  def toggle_share
    @document.toggle_share!
    
    respond_to do |format|
      format.html { redirect_to @document, notice: @document.share_enabled? ? "Sharing enabled!" : "Sharing disabled!" }
      format.json { render json: { share_enabled: @document.share_enabled, share_url: @document.share_url } }
    end
  end
  
  def export_pdf
    # Simple HTML to PDF conversion
    html_content = <<-HTML
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
          .meta { color: #666; font-size: 12px; margin-bottom: 20px; }
          .content { line-height: 1.6; }
        </style>
      </head>
      <body>
        <h1>#{@document.title}</h1>
        <div class="meta">
          <p>Created by: #{@document.user.name}</p>
          <p>Last updated: #{@document.updated_at.strftime('%B %d, %Y at %I:%M %p')}</p>
        </div>
        <div class="content">
          #{@document.body || ""}
        </div>
      </body>
      </html>
    HTML
    
    send_data html_content,
              filename: "#{@document.title.parameterize}.html",
              type: "text/html",
              disposition: "attachment"
  end
  
  def export_docx
    # Simple HTML export (can be opened in Word)
    html_content = <<-HTML
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
          .meta { color: #666; font-size: 12px; margin-bottom: 20px; }
          .content { line-height: 1.6; }
        </style>
      </head>
      <body>
        <h1>#{@document.title}</h1>
        <div class="meta">
          <p>Created by: #{@document.user.name}</p>
          <p>Last updated: #{@document.updated_at.strftime('%B %d, %Y at %I:%M %p')}</p>
        </div>
        <div class="content">
          #{@document.body || ""}
        </div>
      </body>
      </html>
    HTML
    
    send_data html_content,
              filename: "#{@document.title.parameterize}.html",
              type: "text/html",
              disposition: "attachment"
  end
  
  def shared
    @shared_documents = Document.joins(:document_versions)
                               .where(document_versions: { user_id: current_user.id })
                               .where.not(user_id: current_user.id)
                               .distinct
                               .recent
  end
  
  private
  
  def set_document
    @document = Document.find(params[:id])
  end
  
  def document_params
    params.require(:document).permit(:title, :body, images: [])
  end
end
