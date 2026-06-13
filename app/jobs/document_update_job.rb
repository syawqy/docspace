class DocumentUpdateJob < ApplicationJob
  queue_as :default
  
  def perform(document_id, content, user_id)
    document = Document.find(document_id)
    user = User.find(user_id)
    
    document.update!(
      body: content,
      last_edited_by: user.name
    )
  end
end
