
import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api/products';
const ORDER_URL = 'http://localhost:5000/api/orders';
const LOW_STOCK_LIMIT = 5;

function Admin({ onBack }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('products');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [reviewingRequest, setReviewingRequest] = useState('');

  const emptyForm = {
    name: '',
    description: '',
    category: 'Fruits',
    price: '',
    image: '',
    stock: 50
  };

  const [form, setForm] = useState(emptyForm);

  const getHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`
  });

  const fetchProducts = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load products');
      }

      setProducts(data);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoadingOrders(true);

      const response = await fetch(`${ORDER_URL}/all`, {
        headers: getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load orders');
      }

      setOrders(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  // SMART INVENTORY COUNTS
  const lowStockProducts = products.filter(
    (product) =>
      Number(product.stock) > 0 &&
      Number(product.stock) <= LOW_STOCK_LIMIT
  );

  const outOfStockProducts = products.filter(
    (product) => Number(product.stock) <= 0
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((oldForm) => ({
      ...oldForm,
      [name]: value
    }));
  };

  // ADD OR UPDATE PRODUCT
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      const productData = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock)
      };

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: getHeaders(),
        body: JSON.stringify(productData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Operation failed');
      }

      setMessage(data.message || 'Product saved successfully!');
      setForm(emptyForm);
      setEditingId(null);

      await fetchProducts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // EDIT PRODUCT
  const editProduct = (product) => {
    setEditingId(product._id);

    setForm({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: product.price,
      image: product.image,
      stock: product.stock
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // DELETE PRODUCT
  const deleteProduct = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Delete failed');
      }

      setMessage(data.message || 'Product deleted successfully!');
      await fetchProducts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage('');
  };

  // UPDATE CUSTOMER ORDER STATUS
  const updateOrderStatus = async (orderId, orderStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to mark this order as ${orderStatus}?`
    );

    if (!confirmed) return;

    try {
      setMessage('');

      const response = await fetch(
        `${ORDER_URL}/${orderId}/status`,
        {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({ orderStatus })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not update order');
      }

      setMessage(data.message || 'Order status updated successfully!');
      await fetchOrders();
      await fetchProducts();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // APPROVE OR REJECT CUSTOMER REQUEST
  const reviewRequest = async (orderId, type, decision) => {
    const requestName = type === 'cancellation'
      ? 'cancellation'
      : 'return';

    const confirmed = window.confirm(
      `Are you sure you want to ${decision.toLowerCase()} this ${requestName} request?`
    );

    if (!confirmed) return;

    const requestKey = `${orderId}-${type}`;

    try {
      setReviewingRequest(requestKey);
      setMessage('');

      const response = await fetch(
        `${ORDER_URL}/${orderId}/${type}`,
        {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({ decision })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not review request');
      }

      setMessage(data.message || 'Request reviewed successfully!');

      await fetchOrders();
      await fetchProducts();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setReviewingRequest('');
    }
  };

  // STATUS BADGE CLASS
  const getStatusClass = (status) => {
    switch (status) {
      case 'Pending':
      case 'Requested':
        return 'status-pending';
      case 'Accepted':
        return 'status-accepted';
      case 'Packed':
        return 'status-packed';
      case 'Out for Delivery':
        return 'status-shipping';
      case 'Delivered':
      case 'Approved':
      case 'Returned':
        return 'status-delivered';
      case 'Rejected':
      case 'Cancelled':
        return 'status-rejected';
      default:
        return '';
    }
  };

  // INVENTORY STATUS
  const getInventoryStatus = (stock) => {
    if (Number(stock) <= 0) {
      return { label: 'Out of Stock', className: 'inventory-out' };
    }

    if (Number(stock) <= LOW_STOCK_LIMIT) {
      return { label: 'Low Stock', className: 'inventory-low' };
    }

    return { label: 'In Stock', className: 'inventory-good' };
  };

  return (
    <div className="admin-page">

      <header className="admin-header">
        <h1>🛒 QuickCart Admin</h1>
        <button onClick={onBack}>Back to Shop</button>
      </header>

      <main className="admin-content">

        <h2>Admin Dashboard</h2>

        <div className="admin-tabs">
          <button
            className={activeTab === 'products' ? 'active' : ''}
            onClick={() => {
              setActiveTab('products');
              setMessage('');
            }}
          >
            📦 Product Management ({products.length})
          </button>

          <button
            className={activeTab === 'orders' ? 'active' : ''}
            onClick={() => {
              setActiveTab('orders');
              setMessage('');
              fetchOrders();
            }}
          >
            🛍️ Customer Orders ({orders.length})
          </button>
        </div>

        {message && (
          <p className="admin-message">{message}</p>
        )}

        {/* PRODUCT MANAGEMENT */}
        {activeTab === 'products' && (
          <>

            <h2>📊 Smart Inventory Overview</h2>

            <div className="inventory-summary">

              <div className="inventory-summary-card">
                <h3>{products.length}</h3>
                <p>Total Products</p>
              </div>

              <div className="inventory-summary-card inventory-warning-card">
                <h3>{lowStockProducts.length}</h3>
                <p>⚠️ Low Stock Products</p>
              </div>

              <div className="inventory-summary-card inventory-danger-card">
                <h3>{outOfStockProducts.length}</h3>
                <p>❌ Out of Stock Products</p>
              </div>

            </div>

            {(lowStockProducts.length > 0 ||
              outOfStockProducts.length > 0) && (
              <div className="inventory-alert">
                <h3>⚠️ Inventory Alerts</h3>

                {lowStockProducts.map((product) => (
                  <p key={product._id}>
                    ⚠️ {product.name} — Only {product.stock} left!
                  </p>
                ))}

                {outOfStockProducts.map((product) => (
                  <p key={product._id}>
                    ❌ {product.name} — Out of stock!
                  </p>
                ))}
              </div>
            )}

            {lowStockProducts.length === 0 &&
              outOfStockProducts.length === 0 && (
              <p className="inventory-all-good">
                ✅ All products have sufficient stock!
              </p>
            )}

            <button
              onClick={fetchProducts}
              className="inventory-refresh-button"
            >
              🔄 Refresh Inventory
            </button>

            <h2>Product Management</h2>

            <form className="admin-form" onSubmit={handleSubmit}>
              <h3>
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h3>

              <label>Product Name</label>
              <input
                name="name"
                placeholder="Product name"
                value={form.name}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                placeholder="Product description"
                value={form.description}
                onChange={handleChange}
              />

              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                <option>Fruits</option>
                <option>Vegetables</option>
                <option>Clothing</option>
                <option>Electronics</option>
                <option>Household</option>
                <option>Groceries</option>
              </select>

              <label>Price</label>
              <input
                name="price"
                type="number"
                min="0"
                placeholder="Price"
                value={form.price}
                onChange={handleChange}
                required
              />

              <label>Product Image URL</label>
              <input
                name="image"
                type="url"
                placeholder="Product image URL"
                value={form.image}
                onChange={handleChange}
                required
              />

              <label>Stock Quantity</label>
              <input
                name="stock"
                type="number"
                min="0"
                placeholder="Stock quantity"
                value={form.stock}
                onChange={handleChange}
                required
              />

              <button type="submit">
                {editingId ? 'Update Product' : 'Add Product'}
              </button>

              {editingId && (
                <button type="button" onClick={cancelEdit}>
                  Cancel Edit
                </button>
              )}
            </form>

            <h2>All Products ({products.length})</h2>

            <div className="admin-products">
              {products.map((product) => {
                const inventoryStatus = getInventoryStatus(product.stock);

                return (
                  <div className="admin-product-card" key={product._id}>
                    <img src={product.image} alt={product.name} />

                    <div>
                      <h3>{product.name}</h3>
                      <p>{product.category}</p>
                      <p>Price: ₹{product.price}</p>
                      <p>Stock: {product.stock}</p>

                      <span className={`inventory-status ${inventoryStatus.className}`}>
                        {inventoryStatus.label}
                      </span>

                      <button onClick={() => editProduct(product)}>
                        Edit
                      </button>

                      <button onClick={() => deleteProduct(product._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* CUSTOMER ORDER MANAGEMENT */}
        {activeTab === 'orders' && (
          <>
            <h2>Customer Orders</h2>

            <button onClick={fetchOrders} disabled={loadingOrders}>
              {loadingOrders ? 'Loading...' : '🔄 Refresh Orders'}
            </button>

            {loadingOrders && (
              <p>Loading customer orders...</p>
            )}

            {!loadingOrders && orders.length === 0 && (
              <p>No customer orders found.</p>
            )}

            <div className="admin-orders">
              {orders.map((order) => {
                const cancellation = order.cancellation || {};
                const returnRequest = order.returnRequest || {};

                const cancellationKey = `${order._id}-cancellation`;
                const returnKey = `${order._id}-return`;

                return (
                  <div className="admin-order-card" key={order._id}>

                    <div className="order-card-heading">
                      <h3>
                        Order #{order._id.slice(-8).toUpperCase()}
                      </h3>

                      <span className={`status-badge ${getStatusClass(order.orderStatus)}`}>
                        {order.orderStatus}
                      </span>
                    </div>

                    <div className="order-customer-details">
                      <p>
                        <strong>Customer:</strong> {order.customerName}
                      </p>

                      <p>
                        <strong>Email:</strong> {order.email}
                      </p>

                      <p>
                        <strong>Phone:</strong> {order.phone || 'Not provided'}
                      </p>

                      <p>
                        <strong>Delivery Address:</strong> {order.deliveryAddress}
                      </p>

                      <p>
                        <strong>Payment:</strong> {order.paymentMethod}
                      </p>

                      <p>
                        <strong>Payment Status:</strong> {order.paymentStatus}
                      </p>
                    </div>

                    <h4>🛍️ Ordered Products</h4>

                    <div className="order-items">
                      {order.items.map((item, index) => (
                        <div
                          className="order-item"
                          key={item._id || index}
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                          />

                          <div>
                            <p><strong>{item.name}</strong></p>
                            <p>Quantity: {item.quantity}</p>
                            <p>Price: ₹{item.price}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <h3 className="order-total">
                      Total: ₹{order.totalAmount}
                    </h3>

                    <p className="order-status-line">
                      <strong>Order Status:</strong>
                      <span className={`status-badge ${getStatusClass(order.orderStatus)}`}>
                        {order.orderStatus}
                      </span>
                    </p>

                    <p>
                      <strong>Order Date:</strong>{' '}
                      {new Date(order.createdAt).toLocaleString()}
                    </p>

                    {/* CANCELLATION REQUEST REVIEW */}
                    <div className="admin-request-panel">
                      <h3>❌ Cancellation Request</h3>

                      <p>
                        <strong>Request Status:</strong>{' '}
                        <span className={`status-badge ${getStatusClass(cancellation.status)}`}>
                          {cancellation.status || 'Not Requested'}
                        </span>
                      </p>

                      {cancellation.reason && (
                        <p>
                          <strong>Customer Reason:</strong>{' '}
                          {cancellation.reason}
                        </p>
                      )}

                      {cancellation.status === 'Requested' && (
                        <div className="admin-request-actions">
                          <button
                            className="accept-button"
                            disabled={reviewingRequest === cancellationKey}
                            onClick={() =>
                              reviewRequest(order._id, 'cancellation', 'Approved')
                            }
                          >
                            {reviewingRequest === cancellationKey
                              ? 'Processing...'
                              : '✅ Approve Cancellation'}
                          </button>

                          <button
                            className="reject-button"
                            disabled={reviewingRequest === cancellationKey}
                            onClick={() =>
                              reviewRequest(order._id, 'cancellation', 'Rejected')
                            }
                          >
                            ❌ Reject Cancellation
                          </button>
                        </div>
                      )}
                    </div>

                    {/* RETURN REQUEST REVIEW */}
                    <div className="admin-request-panel">
                      <h3>↩️ Product Return Request</h3>

                      <p>
                        <strong>Request Status:</strong>{' '}
                        <span className={`status-badge ${getStatusClass(returnRequest.status)}`}>
                          {returnRequest.status || 'Not Requested'}
                        </span>
                      </p>

                      {returnRequest.reason && (
                        <p>
                          <strong>Customer Reason:</strong>{' '}
                          {returnRequest.reason}
                        </p>
                      )}

                      {returnRequest.status === 'Requested' && (
                        <div className="admin-request-actions">
                          <button
                            className="accept-button"
                            disabled={reviewingRequest === returnKey}
                            onClick={() =>
                              reviewRequest(order._id, 'return', 'Approved')
                            }
                          >
                            {reviewingRequest === returnKey
                              ? 'Processing...'
                              : '✅ Approve Return'}
                          </button>

                          <button
                            className="reject-button"
                            disabled={reviewingRequest === returnKey}
                            onClick={() =>
                              reviewRequest(order._id, 'return', 'Rejected')
                            }
                          >
                            ❌ Reject Return
                          </button>
                        </div>
                      )}
                    </div>

                    {/* NORMAL ORDER ACTIONS */}
                    {order.orderStatus === 'Pending' && (
                      <div className="order-actions">
                        <button
                          className="accept-button"
                          onClick={() =>
                            updateOrderStatus(order._id, 'Accepted')
                          }
                        >
                          ✅ Accept Order
                        </button>

                        <button
                          className="reject-button"
                          onClick={() =>
                            updateOrderStatus(order._id, 'Rejected')
                          }
                        >
                          ❌ Reject Order
                        </button>
                      </div>
                    )}

                    {order.orderStatus === 'Accepted' && (
                      <button
                        className="progress-button"
                        onClick={() =>
                          updateOrderStatus(order._id, 'Packed')
                        }
                      >
                        📦 Mark as Packed
                      </button>
                    )}

                    {order.orderStatus === 'Packed' && (
                      <button
                        className="progress-button"
                        onClick={() =>
                          updateOrderStatus(order._id, 'Out for Delivery')
                        }
                      >
                        🚚 Out for Delivery
                      </button>
                    )}

                    {order.orderStatus === 'Out for Delivery' && (
                      <button
                        className="progress-button"
                        onClick={() =>
                          updateOrderStatus(order._id, 'Delivered')
                        }
                      >
                        ✅ Mark as Delivered
                      </button>
                    )}

                    {order.orderStatus === 'Rejected' && (
                      <p className="order-final-message rejected-message">
                        ❌ This order was rejected.
                      </p>
                    )}

                    {order.orderStatus === 'Cancelled' && (
                      <p className="order-final-message rejected-message">
                        ❌ This order was cancelled.
                      </p>
                    )}

                    {order.orderStatus === 'Delivered' && (
                      <p className="order-final-message delivered-message">
                        🎉 Order successfully delivered!
                      </p>
                    )}

                    {order.orderStatus === 'Returned' && (
                      <p className="order-final-message delivered-message">
                        ↩️ Return request approved.
                      </p>
                    )}

                  </div>
                );
              })}
            </div>
          </>
        )}

      </main>
    </div>
  );
}

export default Admin;
