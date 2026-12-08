
import { useEffect, useState } from 'react';

const ORDER_URL = 'http://localhost:5000/api/orders';

const orderSteps = [
  'Pending',
  'Accepted',
  'Packed',
  'Out for Delivery',
  'Delivered'
];

function MyOrders({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [cancelReasons, setCancelReasons] = useState({});
  const [returnReasons, setReturnReasons] = useState({});
  const [busyOrder, setBusyOrder] = useState('');

  const fetchOrders = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');
      setSuccess('');

      const response = await fetch(`${ORDER_URL}/my-orders`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load orders');
      }

      setOrders(data);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const submitRequest = async (orderId, type) => {
    const reason = type === 'cancel'
      ? cancelReasons[orderId]
      : returnReasons[orderId];

    if (!reason || !reason.trim()) {
      setError('Please enter a reason before submitting.');
      return;
    }

    try {
      setBusyOrder(orderId);
      setError('');
      setSuccess('');

      const response = await fetch(
        `${ORDER_URL}/my-orders/${orderId}/${type}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            reason: reason.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      setSuccess(data.message);

      if (type === 'cancel') {
        setCancelReasons((previous) => ({
          ...previous,
          [orderId]: ''
        }));
      } else {
        setReturnReasons((previous) => ({
          ...previous,
          [orderId]: ''
        }));
      }

      await fetchOrders();

    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setBusyOrder('');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Pending':
        return 'status-pending';
      case 'Accepted':
        return 'status-accepted';
      case 'Packed':
        return 'status-packed';
      case 'Out for Delivery':
        return 'status-shipping';
      case 'Delivered':
        return 'status-delivered';
      case 'Rejected':
      case 'Cancelled':
        return 'status-rejected';
      case 'Returned':
        return 'status-delivered';
      default:
        return '';
    }
  };

  const getRequestClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'status-delivered';
      case 'Rejected':
        return 'status-rejected';
      case 'Requested':
        return 'status-pending';
      default:
        return '';
    }
  };

  const getProgress = (status) => {
    return orderSteps.indexOf(status);
  };

  return (
    <div className="my-orders-page">

      <header className="my-orders-header">
        <div>
          <h1>🛒 QuickCart</h1>
          <p>Your orders, your shopping journey</p>
        </div>

        <button onClick={onBack}>
          ← Back to Shop
        </button>
      </header>

      <main className="my-orders-container">

        <div className="my-orders-title">
          <div>
            <h2>📦 My Orders</h2>
            <p>Track and manage your purchases</p>
          </div>

          <button
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : '🔄 Refresh Orders'}
          </button>
        </div>

        {loading && (
          <div className="orders-message">
            Loading your orders...
          </div>
        )}

        {error && (
          <div className="orders-error">
            {error}
          </div>
        )}

        {success && (
          <div className="orders-success">
            ✅ {success}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="empty-orders">
            <h2>🛍️ No Orders Yet!</h2>
            <p>You haven't placed any orders yet.</p>
            <button onClick={onBack}>
              Start Shopping
            </button>
          </div>
        )}

        {!loading && orders.map((order) => {
          const progress = getProgress(order.orderStatus);
          const rejected = order.orderStatus === 'Rejected';
          const cancelled = order.orderStatus === 'Cancelled';
          const returned = order.orderStatus === 'Returned';

          const cancellation = order.cancellation || {};
          const returnRequest = order.returnRequest || {};

          const canCancel = ['Pending', 'Accepted'].includes(
            order.orderStatus
          ) && cancellation.status === 'Not Requested';

          const canReturn =
            order.orderStatus === 'Delivered' &&
            returnRequest.status === 'Not Requested';

          return (
            <div className="customer-order-card" key={order._id}>

              <div className="customer-order-top">
                <div>
                  <h3>
                    Order #{order._id.slice(-8).toUpperCase()}
                  </h3>

                  <p>
                    Placed on:{' '}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <span className={`status-badge ${getStatusClass(order.orderStatus)}`}>
                  {order.orderStatus}
                </span>
              </div>

              {!rejected && !cancelled && !returned && (
                <div className="tracking-section">
                  <h3>🚚 Delivery Progress</h3>

                  <div className="tracking-steps">
                    {orderSteps.map((step, index) => (
                      <div
                        className={`tracking-step ${
                          index <= progress ? 'completed' : ''
                        }`}
                        key={step}
                      >
                        <div className="tracking-circle">
                          {index < progress ? '✓' : index + 1}
                        </div>

                        <p>{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rejected && (
                <div className="customer-rejected-message">
                  ❌ Unfortunately, this order has been rejected.
                </div>
              )}

              {cancelled && (
                <div className="customer-rejected-message">
                  ❌ This order has been cancelled.
                </div>
              )}

              {returned && (
                <div className="orders-success">
                  ↩️ Your return request was approved.
                </div>
              )}

              <div className="customer-order-details">
                <h3>🛍️ Ordered Products</h3>

                {order.items.map((item, index) => (
                  <div className="customer-order-item" key={item._id || index}>
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(event) => {
                        event.currentTarget.src =
                          'https://placehold.co/150x150?text=No+Image';
                      }}
                    />

                    <div className="customer-product-info">
                      <h4>{item.name}</h4>
                      <p>Quantity: {item.quantity}</p>
                      <p>Price: ₹{item.price}</p>
                      <strong>
                        Subtotal: ₹{item.price * item.quantity}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* CANCELLATION REQUEST */}
              <div className="order-request-section">
                <h3>❌ Cancellation Request</h3>

                <p>
                  Request Status:{' '}
                  <span className={`status-badge ${getRequestClass(cancellation.status)}`}>
                    {cancellation.status || 'Not Requested'}
                  </span>
                </p>

                {cancellation.reason && (
                  <p>Reason: {cancellation.reason}</p>
                )}

                {canCancel && (
                  <div className="request-form">
                    <textarea
                      placeholder="Enter your cancellation reason..."
                      value={cancelReasons[order._id] || ''}
                      onChange={(event) =>
                        setCancelReasons((previous) => ({
                          ...previous,
                          [order._id]: event.target.value
                        }))
                      }
                      rows="3"
                    />

                    <button
                      onClick={() => submitRequest(order._id, 'cancel')}
                      disabled={busyOrder === order._id}
                    >
                      {busyOrder === order._id
                        ? 'Submitting...'
                        : 'Submit Cancellation Request'}
                    </button>
                  </div>
                )}
              </div>

              {/* RETURN REQUEST */}
              <div className="order-request-section">
                <h3>↩️ Product Return</h3>

                <p>
                  Return Status:{' '}
                  <span className={`status-badge ${getRequestClass(returnRequest.status)}`}>
                    {returnRequest.status || 'Not Requested'}
                  </span>
                </p>

                {returnRequest.reason && (
                  <p>Reason: {returnRequest.reason}</p>
                )}

                {canReturn && (
                  <div className="request-form">
                    <textarea
                      placeholder="Enter your return reason..."
                      value={returnReasons[order._id] || ''}
                      onChange={(event) =>
                        setReturnReasons((previous) => ({
                          ...previous,
                          [order._id]: event.target.value
                        }))
                      }
                      rows="3"
                    />

                    <button
                      onClick={() => submitRequest(order._id, 'return')}
                      disabled={busyOrder === order._id}
                    >
                      {busyOrder === order._id
                        ? 'Submitting...'
                        : 'Submit Return Request'}
                    </button>
                  </div>
                )}

                {returnRequest.status === 'Approved' && (
                  <p>✅ Your return has been approved by the admin.</p>
                )}
              </div>

              <div className="customer-order-summary">
                <div>
                  <p>Payment Method</p>
                  <strong>{order.paymentMethod}</strong>
                </div>

                <div>
                  <p>Payment Status</p>
                  <strong>{order.paymentStatus}</strong>
                </div>

                <div>
                  <p>Delivery Address</p>
                  <strong>{order.deliveryAddress}</strong>
                </div>

                <div className="customer-total">
                  <p>Order Total</p>
                  <h2>₹{order.totalAmount}</h2>
                </div>
              </div>

            </div>
          );
        })}

      </main>
    </div>
  );
}

export default MyOrders;
