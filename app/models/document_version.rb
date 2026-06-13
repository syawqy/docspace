class DocumentVersion < ApplicationRecord
  belongs_to :document
  belongs_to :user
  
  validates :body, presence: true
  
  scope :recent, -> { order(created_at: :desc) }
end
