
const express = require('express');
const mongoose = require('mongoose');

const Order = require('../models/Order');
const Product = require('../models/Product');

const {
    verifyToken,
    verifyAdmin
} = require('../middleware/authMiddleware');

const router = express.Router();

// RESTORE STOCK FOR AN ORDER
async function restoreOrderStock(order) {
    if (order.stockRestored) {
        return;
    }

    // Claim stock restoration to prevent duplicate restoration
    const claimedOrder = await Order.findOneAndUpdate(
        {
            _id: order._id,
            stockRestored: false
        },
        {
            $set: { stockRestored: true }
        },
        { new: true }
    );

    if (!claimedOrder) {
        return;
    }

    try {
        for (const item of claimedOrder.items) {
            await Product.updateOne(
                { _id: item.product },
                { $inc: { stock: item.quantity } }
            );
        }
    } catch (error) {
        console.error('Stock restoration needs attention:', error);
        throw new Error(
            'Order status was updated, but stock restoration needs admin attention.'
        );
    }
}

// CUSTOMER: PLACE AN ORDER
router.post('/', verifyToken, async (req, res) => {
    const reservedItems = [];

    try {
        const { items, deliveryAddress, paymentMethod } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: 'Your cart is empty'
            });
        }

        if (
            !deliveryAddress ||
            typeof deliveryAddress !== 'string' ||
            !deliveryAddress.trim()
        ) {
            return res.status(400).json({
                message: 'Delivery address is required'
            });
        }

        if (!['COD', 'Online'].includes(paymentMethod)) {
            return res.status(400).json({
                message: 'Invalid payment method'
            });
        }

        for (const item of items) {
            if (
                !mongoose.isValidObjectId(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({
                    message: 'Invalid product or quantity'
                });
            }
        }

        const orderItems = [];
        let totalAmount = 0;

        for (const item of items) {
            const product = await Product.findOneAndUpdate(
                {
                    _id: item.productId,
                    isAvailable: true,
                    stock: { $gte: item.quantity }
                },
                {
                    $inc: { stock: -item.quantity }
                },
                {
                    new: false
                }
            );

            if (!product) {
                const existingProduct = await Product.findById(
                    item.productId
                );

                if (!existingProduct || !existingProduct.isAvailable) {
                    throw new Error('A selected product is unavailable');
                }

                throw new Error(
                    `Not enough stock for ${existingProduct.name}. Available stock: ${existingProduct.stock}`
                );
            }

            reservedItems.push({
                productId: product._id,
                quantity: item.quantity
            });

            orderItems.push({
                product: product._id,
                name: product.name,
                image: product.image,
                price: product.price,
                quantity: item.quantity
            });

            totalAmount += product.price * item.quantity;
        }

        const order = await Order.create({
            customer: req.user.id,
            customerName: req.body.customerName || 'Customer',
            email: req.body.email || '',
            phone: req.body.phone || '',
            items: orderItems,
            totalAmount,
            deliveryAddress: deliveryAddress.trim(),
            paymentMethod,
            paymentStatus: 'Pending',
            orderStatus: 'Pending'
        });

        reservedItems.length = 0;

        res.status(201).json({
            message: 'Order placed successfully! Stock updated.',
            order
        });

    } catch (error) {
        try {
            for (const item of reservedItems) {
                await Product.updateOne(
                    { _id: item.productId },
                    { $inc: { stock: item.quantity } }
                );
            }
        } catch (restoreError) {
            console.error('Stock restoration error:', restoreError);
        }

        res.status(400).json({
            message: error.message || 'Failed to place order'
        });
    }
});

// CUSTOMER: VIEW OWN ORDERS
router.get('/my-orders', verifyToken, async (req, res) => {
    try {
        const orders = await Order.find({
            customer: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch your orders',
            error: error.message
        });
    }
});

// CUSTOMER: REQUEST ORDER CANCELLATION
router.post('/my-orders/:id/cancel', verifyToken, async (req, res) => {
    try {
        const { reason } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                message: 'Please provide a cancellation reason'
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            customer: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        if (!['Pending', 'Accepted'].includes(order.orderStatus)) {
            return res.status(400).json({
                message: 'Cancellation is available only for Pending or Accepted orders'
            });
        }

        if (order.cancellation.status !== 'Not Requested') {
            return res.status(400).json({
                message: 'A cancellation request has already been submitted'
            });
        }

        order.cancellation.status = 'Requested';
        order.cancellation.reason = reason.trim();
        order.cancellation.requestedAt = new Date();

        await order.save();

        res.status(200).json({
            message: 'Cancellation request submitted successfully',
            order
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to submit cancellation request',
            error: error.message
        });
    }
});

// CUSTOMER: REQUEST PRODUCT RETURN
router.post('/my-orders/:id/return', verifyToken, async (req, res) => {
    try {
        const { reason } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                message: 'Please provide a return reason'
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            customer: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        if (order.orderStatus !== 'Delivered') {
            return res.status(400).json({
                message: 'You can request a return only after delivery'
            });
        }

        if (order.returnRequest.status !== 'Not Requested') {
            return res.status(400).json({
                message: 'A return request has already been submitted'
            });
        }

        order.returnRequest.status = 'Requested';
        order.returnRequest.reason = reason.trim();
        order.returnRequest.requestedAt = new Date();

        await order.save();

        res.status(200).json({
            message: 'Return request submitted successfully',
            order
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to submit return request',
            error: error.message
        });
    }
});

// ADMIN: VIEW ALL CUSTOMER ORDERS
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('customer', 'name email phone')
            .sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch orders',
            error: error.message
        });
    }
});

// ADMIN: APPROVE OR REJECT CANCELLATION
router.put('/:id/cancellation', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { decision } = req.body;

        if (!['Approved', 'Rejected'].includes(decision)) {
            return res.status(400).json({
                message: 'Decision must be Approved or Rejected'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            'cancellation.status': 'Requested',
            orderStatus: { $in: ['Pending', 'Accepted'] }
        });

        if (!order) {
            return res.status(404).json({
                message: 'Pending cancellation request not found'
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                'cancellation.status': 'Requested',
                orderStatus: order.orderStatus
            },
            {
                $set: {
                    'cancellation.status': decision,
                    'cancellation.reviewedAt': new Date(),
                    'cancellation.reviewedBy': req.user.id,
                    ...(decision === 'Approved'
                        ? { orderStatus: 'Cancelled' }
                        : {})
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                message: 'Request already reviewed. Refresh and try again.'
            });
        }

        if (decision === 'Approved') {
            await restoreOrderStock(updatedOrder);
        }

        res.status(200).json({
            message: `Cancellation request ${decision.toLowerCase()} successfully`,
            order: updatedOrder
        });

    } catch (error) {
        res.status(500).json({
            message: error.message || 'Failed to review cancellation request'
        });
    }
});

// ADMIN: APPROVE OR REJECT RETURN
router.put('/:id/return', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { decision } = req.body;

        if (!['Approved', 'Rejected'].includes(decision)) {
            return res.status(400).json({
                message: 'Decision must be Approved or Rejected'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: req.params.id,
                orderStatus: 'Delivered',
                'returnRequest.status': 'Requested'
            },
            {
                $set: {
                    'returnRequest.status': decision,
                    'returnRequest.reviewedAt': new Date(),
                    'returnRequest.reviewedBy': req.user.id,
                    ...(decision === 'Approved'
                        ? { orderStatus: 'Returned' }
                        : {})
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(404).json({
                message: 'Pending return request not found'
            });
        }

        res.status(200).json({
            message: `Return request ${decision.toLowerCase()} successfully`,
            order: updatedOrder
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to review return request',
            error: error.message
        });
    }
});

// ADMIN: UPDATE ORDER STATUS
router.put('/:id/status', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { orderStatus } = req.body;

        const allowedTransitions = {
            Pending: ['Accepted', 'Rejected'],
            Accepted: ['Packed'],
            Packed: ['Out for Delivery'],
            'Out for Delivery': ['Delivered']
        };

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        if (
            !['Accepted', 'Rejected', 'Packed', 'Out for Delivery', 'Delivered']
                .includes(orderStatus)
        ) {
            return res.status(400).json({
                message: 'Invalid order status'
            });
        }

        const currentOrder = await Order.findById(req.params.id);

        if (!currentOrder) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const currentStatus = currentOrder.orderStatus;
        const allowedNext = allowedTransitions[currentStatus] || [];

        if (!allowedNext.includes(orderStatus)) {
            return res.status(400).json({
                message: `Cannot change order from ${currentStatus} to ${orderStatus}`
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: req.params.id,
                orderStatus: currentStatus
            },
            {
                $set: { orderStatus }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                message: 'Order status changed. Refresh and try again.'
            });
        }

        if (orderStatus === 'Rejected') {
            await restoreOrderStock(updatedOrder);
        }

        res.status(200).json({
            message: orderStatus === 'Rejected'
                ? 'Order rejected and stock restored successfully!'
                : 'Order status updated successfully',
            order: updatedOrder
        });

    } catch (error) {
        res.status(500).json({
            message: error.message || 'Failed to update order status'
        });
    }
});

module.exports = router;
