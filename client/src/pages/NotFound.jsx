import { Link } from 'react-router';

function NotFound() {
  return (
    <>
      <h1 className="text-[28px] leading-[1.3] font-[750] tracking-[-1px]">
        Страницата не е намерена
      </h1>
      <Link to="/" className="font-semibold text-primary hover:underline">
        Към началото
      </Link>
    </>
  );
}

export default NotFound;
