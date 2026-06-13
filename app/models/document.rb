class Document < ApplicationRecord
  belongs_to :user
  has_many :document_versions, dependent: :destroy
  has_many_attached :images
  
  validates :title, presence: true
  
  after_save :create_version, if: :saved_change_to_body?
  before_save :ensure_share_token
  
  scope :recent, -> { order(updated_at: :desc) }
  
  def collaborators
    User.where(id: document_versions.select(:user_id).distinct).where.not(id: user_id)
  end
  
  def last_version
    document_versions.order(created_at: :desc).first
  end
  
  def share_url
    return nil unless share_token.present?
    Rails.application.routes.url_helpers.share_document_url(self, token: share_token, host: "43.129.39.107", port: 3000)
  end
  
  def toggle_share!
    update!(share_enabled: !share_enabled)
  end
  
  private
  
  def create_version
    document_versions.create(body: body, user: user)
  end
  
  def ensure_share_token
    self.share_token ||= SecureRandom.urlsafe_base64(16)
    self.share_enabled = false if share_enabled.nil?
  end
end
