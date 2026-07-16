import { useSelector } from 'react-redux';
import { Link, Redirect } from 'react-router-dom';
import { MainState } from '../slices/mainSlice';
import { RootState } from '../store';
import LoginForm from '../views/LoginForm';

const Login = () => {
  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = user !== null;

  if (loggedIn) {
    return <Redirect to="/" />;
  }

  return (
    <div className="page-content page-login wrap">
      <div className="card login-card">
        <div className="title">Login to continue</div>
        <LoginForm />
        <div className="login-account-delete">
          정지되어 로그인할 수 없나요? <Link to="/delete-account">계정 삭제</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
