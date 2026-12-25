const ErrorState = ({ message, onRetry, children }) => {
    return (
        <div className="flex flex-col items-center gap-3 my-20 text-center">
            <p role="alert" className="text-error font-semibold break-words max-w-full">{message}</p>
            <button className="btn btn-primary" onClick={onRetry}>Retry</button>
            {children}
        </div>
    )
}

export default ErrorState
