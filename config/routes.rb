Rails.application.routes.draw do
  root "documents#index"
  
  get "signup", to: "users#new"
  get "login", to: "sessions#new"
  post "login", to: "sessions#create"
  delete "logout", to: "sessions#destroy"
  
  resources :users, only: [:create]
  resources :documents do
    member do
      post :toggle_share
      get :export_pdf
      get :export_docx
    end
    collection do
      get :shared
    end
  end
  
  get "share/:id/:token", to: "documents#show_shared", as: :share_document
  
  # ActionCable mount
  mount ActionCable.server => "/cable"
end
