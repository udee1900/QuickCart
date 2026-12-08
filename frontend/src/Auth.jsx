
import { useState } from 'react';
import { registerUser, loginUser } from './api';

function Auth({ onLogin }) {
    const [isRegister, setIsRegister] = useState(true);

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        phone: ''
    });

    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setLoading(true);

        try {
            if (isRegister) {
                const result = await registerUser(form);

                setMessage(result.message);
                setIsRegister(false);

                setForm({
                    name: '',
                    email: form.email,
                    password: '',
                    phone: ''
                });
            } else {
                const result = await loginUser({
                    email: form.email,
                    password: form.password
                });

                // Save login details using the correct keys
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));

                setMessage(result.message);

                if (onLogin) {
                    onLogin(result.user);
                }
            }
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h1>🛒 QuickCart</h1>

                <h2>
                    {isRegister ? 'Create Account' : 'Welcome Back!'}
                </h2>

                <p>
                    {isRegister
                        ? 'Register to start shopping'
                        : 'Login to your account'}
                </p>

                <form onSubmit={handleSubmit}>
                    {isRegister && (
                        <>
                            <input
                                name="name"
                                placeholder="Full Name"
                                value={form.name}
                                onChange={handleChange}
                                required
                            />

                            <input
                                name="phone"
                                placeholder="Phone Number"
                                value={form.phone}
                                onChange={handleChange}
                            />
                        </>
                    )}

                    <input
                        type="email"
                        name="email"
                        placeholder="Email Address"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password (minimum 8 characters)"
                        value={form.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                    />

                    <button type="submit" disabled={loading}>
                        {loading
                            ? 'Please wait...'
                            : isRegister
                                ? 'Register'
                                : 'Login'}
                    </button>
                </form>

                {message && (
                    <p className="auth-message">{message}</p>
                )}

                <p>
                    {isRegister
                        ? 'Already have an account?'
                        : "Don't have an account?"}

                    <button
                        type="button"
                        className="switch-button"
                        onClick={() => {
                            setIsRegister(!isRegister);
                            setMessage('');
                        }}
                    >
                        {isRegister ? 'Login' : 'Register'}
                    </button>
                </p>
            </div>
        </div>
    );
}

export default Auth;
