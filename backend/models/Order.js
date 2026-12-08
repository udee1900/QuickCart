
const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: [
                'Not Requested',
                'Requested',
                'Approved',
                'Rejected'
            ],
            default: 'Not Requested'
        },
        reason: {
            type: String,
            default: ''
        },
        requestedAt: {
            type: Date,
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        customerName: {
            type: String,
            required: true
        },

        email: {
            type: String,
            required: true
        },

        phone: {
            type: String,
            default: ''
        },

        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product',
                    required: true
                },
                name: {
                    type: String,
                    required: true
                },
                image: {
                    type: String,
                    required: true
                },
                price: {
                    type: Number,
                    required: true
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ],

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        deliveryAddress: {
            type: String,
            required: true
        },

        paymentMethod: {
            type: String,
            enum: ['COD', 'Online'],
            default: 'COD'
        },

        paymentStatus: {
            type: String,
            enum: ['Pending', 'Paid', 'Failed'],
            default: 'Pending'
        },

        orderStatus: {
            type: String,
            enum: [
                'Pending',
                'Accepted',
                'Rejected',
                'Packed',
                'Out for Delivery',
                'Delivered',
                'Cancelled',
                'Returned'
            ],
            default: 'Pending'
        },

        cancellation: {
            type: requestSchema,
            default: () => ({})
        },

        returnRequest: {
            type: requestSchema,
            default: () => ({})
        },

        stockRestored: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Order', orderSchema);
