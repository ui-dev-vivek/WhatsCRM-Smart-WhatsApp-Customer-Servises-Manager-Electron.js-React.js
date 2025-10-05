
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';

const LoginPage = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      navigate('/');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    console.log('Login attempt with email:', email);
    console.log('API Base URL:', import.meta.env.VITE_API_BASE_URL);

    // Check if it's a mock login
    if (email === 'test@test.com' && password === 'test') {
      console.log('Using mock login');
      localStorage.setItem('access_token', 'mock_token');
      onLogin();
      navigate('/');
      setLoading(false);
      return;
    }

    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    try {
      console.log('Making API call to:', `${import.meta.env.VITE_API_BASE_URL}/auth/login`);
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/auth/login`, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      console.log('API Response:', response);
      if (response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token);
        onLogin();
        navigate('/');
      }
    } catch (err) {
      console.error('Login error:', err);
      if (err.response?.status === 401) {
        toast.error('Incorrect email or password');
      } else if (err.code === 'ECONNREFUSED') {
        toast.error('Cannot connect to server. Please make sure the server is running. Use test@test.com / test for demo.');
      } else {
        toast.error(`Network error: ${err.message}`);
      }
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-form">
        <h2 className="text-center mb-4">Login</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label>Email address</label>
            <input
              type="email"
              className="form-control"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="d-grid">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  <span className="visually-hidden">Loading...</span>
                </>
              ) : (
                'Login'
              )}
            </button>
          </div>
          <p className="forgot-password text-right mt-2">
            <Link to="/forgot-password">Forgot password?</Link>
          </p>
          <p className="text-center mt-2">
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        
        </form>
      </div>
      </div>
    </div>
  );
};

export default LoginPage;
