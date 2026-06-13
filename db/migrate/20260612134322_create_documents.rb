class CreateDocuments < ActiveRecord::Migration[8.1]
  def change
    create_table :documents do |t|
      t.string :title
      t.text :body
      t.references :user, null: false, foreign_key: true
      t.string :last_edited_by

      t.timestamps
    end
  end
end
