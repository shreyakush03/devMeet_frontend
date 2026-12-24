const AuthCard = ({ title, children }) => {
  return (
    <div className="flex items-center justify-center my-10">
      <div className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}

export default AuthCard
