function Card({ className = '', children }) {
  return (
    <div
      className={`rounded-[18px] border border-line bg-panel p-6 shadow-[0_4px_15px_#32325b08] ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;
