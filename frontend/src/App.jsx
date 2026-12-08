
import { useEffect, useMemo, useState } from 'react';
import Auth from './Auth';
import Admin from './Admin';
import MyOrders from './MyOrders';
import './App.css';

const API_URL = 'http://localhost:5000/api/products';
const ORDER_URL = 'http://localhost:5000/api/orders';

const categories = [
  'All',
  'Fruits',
  'Vegetables',
  'Clothing',
  'Electronics',
  'Household',
  'Groceries'
];

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showMyOrders, setShowMyOrders] = useState(false);

  const [showCheckout, setShowCheckout] = useState(false);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');

  // Load products from MongoDB
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error('Could not load products.');
        }

        const data = await response.json();
        setProducts(data);
      } catch (err) {
        setError(err.message || 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === 'All' || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

  const addToCart = (product) => {
    setCart((oldCart) => {
      const existing = oldCart.find(
        (item) => item._id === product._id
      );

      if (existing) {
        return oldCart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...oldCart, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, amount) => {
    setCart((oldCart) =>
      oldCart
        .map((item) =>
          item._id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((oldCart) =>
      oldCart.filter((item) => item._id !== id)
    );
  };

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Place customer order
  const placeOrder = async (event) => {
    event.preventDefault();

    if (cart.length === 0) {
      setOrderMessage('Your cart is empty.');
      return;
    }

    if (!localStorage.getItem('token')) {
      setOrderMessage('Please log in again.');
      return;
    }

    try {
      setPlacingOrder(true);
      setOrderMessage('');

      const response = await fetch(ORDER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item._id,
            quantity: item.quantity
          })),
          customerName: user.name,
          email: user.email,
          phone,
          deliveryAddress: address,
          paymentMethod: 'COD'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Order could not be placed.');
      }

      setOrderMessage(
        `Order placed successfully! Order ID: ${data.order._id}`
      );

      setCart([]);
      setAddress('');
      setShowCheckout(false);
    } catch (err) {
      setOrderMessage(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');

    setUser(null);
    setCart([]);
    setShowAdmin(false);
    setShowCart(false);
    setShowCheckout(false);
    setShowMyOrders(false);
  };

  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  if (user.role === 'admin' && showAdmin) {
    return (
      <Admin
        onBack={() => {
          setShowAdmin(false);
          window.location.reload();
        }}
      />
    );
  }

  // Show customer's order history
  if (showMyOrders) {
    return (
      <MyOrders
        onBack={() => setShowMyOrders(false)}
      />
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <h2>🛒 QuickCart</h2>

        <div className="nav-actions">
          <span>Welcome, {user.name || 'Customer'}</span>

          {user.role === 'admin' && (
            <button onClick={() => setShowAdmin(true)}>
              ⚙️ Admin Dashboard
            </button>
          )}

          {user.role !== 'admin' && (
            <button
              onClick={() => {
                setShowMyOrders(true);
                setShowCart(false);
                setShowCheckout(false);
              }}
            >
              📦 My Orders
            </button>
          )}

          <button
            onClick={() => {
              setShowCart(!showCart);
              setShowCheckout(false);
            }}
          >
            🛍️ Cart ({cartCount})
          </button>

          <button onClick={logout}>Logout</button>
        </div>
      </nav>

      {orderMessage && (
        <section className="shop-section">
          <p>{orderMessage}</p>
        </section>
      )}

      {!showCart ? (
        <>
          <section className="hero">
            <h1>Everything You Need, In One Place!</h1>
            <p>
              Shop fruits, vegetables, fashion, electronics and more.
            </p>
          </section>

          <section className="shop-section">
            <h2>Shop by Category</h2>

            <div className="category-list">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? 'active' : ''}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="search-box">
              <input
                type="text"
                placeholder="Search for products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <h2>Our Products</h2>

            {loading && <p>Loading products from MongoDB...</p>}
            {error && <p>{error}</p>}

            {!loading && !error && (
              <>
                <div className="products-grid">
                  {filteredProducts.map((product) => (
                    <div className="product-card" key={product._id}>
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.src =
                            'https://placehold.co/500x500?text=Image+Unavailable';
                        }}
                      />

                      <h3>{product.name}</h3>
                      <p>{product.category}</p>
                      <h3>₹{product.price}</h3>

                      <button
                        onClick={() => addToCart(product)}
                        disabled={product.stock <= 0}
                      >
                        {product.stock <= 0
                          ? 'Out of Stock'
                          : 'Add to Cart'}
                      </button>
                    </div>
                  ))}
                </div>

                {filteredProducts.length === 0 && (
                  <p>No products found.</p>
                )}
              </>
            )}
          </section>
        </>
      ) : (
        <section className="cart-section">
          {!showCheckout ? (
            <>
              <h2>🛒 Your Shopping Cart</h2>

              {cart.length === 0 ? (
                <p>Your cart is empty. Start shopping!</p>
              ) : (
                <>
                  {cart.map((item) => (
                    <div className="cart-item" key={item._id}>
                      <img src={item.image} alt={item.name} />

                      <div>
                        <h3>{item.name}</h3>
                        <p>₹{item.price}</p>

                        <button
                          onClick={() => changeQuantity(item._id, -1)}
                        >
                          -
                        </button>

                        <span> {item.quantity} </span>

                        <button
                          onClick={() => changeQuantity(item._id, 1)}
                        >
                          +
                        </button>

                        <button onClick={() => removeFromCart(item._id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}

                  <h2>Total: ₹{cartTotal}</h2>

                  <button onClick={() => setCart([])}>
                    Clear Cart
                  </button>

                  <button onClick={() => setShowCheckout(true)}>
                    Proceed to Checkout
                  </button>
                </>
              )}

              <button onClick={() => setShowCart(false)}>
                Continue Shopping
              </button>
            </>
          ) : (
            <>
              <h2>📦 Checkout</h2>

              <h3>Order Total: ₹{cartTotal}</h3>

              <form onSubmit={placeOrder}>
                <label>Customer Name</label>
                <input value={user.name || ''} readOnly />

                <label>Email Address</label>
                <input value={user.email || ''} readOnly />

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Enter phone number"
                  required
                />

                <label>Delivery Address</label>
                <textarea
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Enter your complete delivery address"
                  rows="4"
                  required
                />

                <h3>Payment Method</h3>
                <p>Cash on Delivery (COD)</p>
                <p>Pay when your order is delivered.</p>

                <button type="submit" disabled={placingOrder}>
                  {placingOrder ? 'Placing Order...' : 'Place Order'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCheckout(false)}
                >
                  Back to Cart
                </button>

                {orderMessage && <p>{orderMessage}</p>}
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default App;
