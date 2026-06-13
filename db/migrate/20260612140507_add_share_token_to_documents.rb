class AddShareTokenToDocuments < ActiveRecord::Migration[8.1]
  def change
    add_column :documents, :share_token, :string
    add_column :documents, :share_enabled, :boolean
  end
end
