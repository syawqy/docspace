# Create a test user
user = User.find_or_create_by!(email: "test@example.com") do |u|
  u.name = "Test User"
  u.password = "password123"
  u.password_confirmation = "password123"
end

puts "Created test user: test@example.com / password123"

# Create some sample documents
documents = [
  { title: "Welcome to DocSpace", body: "This is your first document! DocSpace is a collaborative document editor built with Ruby on Rails.\n\nFeatures:\n- Real-time collaboration\n- Auto-save\n- Version history\n- Rich text editing" },
  { title: "Meeting Notes", body: "Meeting Date: #{Date.today}\n\nAttendees:\n- John Doe\n- Jane Smith\n\nAgenda:\n1. Project update\n2. Budget review\n3. Next steps\n\nAction Items:\n- [ ] Review budget proposal\n- [ ] Schedule follow-up meeting" },
  { title: "Project Roadmap", body: "Q1 Goals:\n- Launch MVP\n- Onboard beta users\n- Gather feedback\n\nQ2 Goals:\n- Implement user feedback\n- Scale infrastructure\n- Marketing push\n\nQ3 Goals:\n- International expansion\n- Premium features\n- Enterprise partnerships" }
]

documents.each do |doc_attrs|
  Document.find_or_create_by!(title: doc_attrs[:title], user: user) do |d|
    d.body = doc_attrs[:body]
    d.last_edited_by = user.name
  end
end

puts "Created #{documents.size} sample documents"
