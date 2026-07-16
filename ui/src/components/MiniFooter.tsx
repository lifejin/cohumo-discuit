import Link from '../components/Link';

const MiniFooter = () => {
  return (
    <footer className="mini-footer">
      <Link to="/about">About</Link>
      <Link to="/terms">Terms</Link>
      <Link to="/privacy-policy">Privacy</Link>
      <Link to="/delete-account">Delete account</Link>
      <Link to="/rights-report">Rights report</Link>
      <Link to="/guidelines">Guidelines</Link>
      {import.meta.env.VITE_GITHUBURL && (
        <a href={import.meta.env.VITE_GITHUBURL} target="_blank" rel="noopener">
          Cohumo on GitHub
        </a>
      )}
      <a href="https://github.com/discuitnet/discuit" target="_blank" rel="noopener">
        Discuit on GitHub
      </a>
      <a href={`mailto:${import.meta.env.VITE_EMAILCONTACT}`}>Contact</a>
      <span>
        © {new Date().getFullYear()} {import.meta.env.VITE_SITENAME}.
      </span>
    </footer>
  );
};

export default MiniFooter;
