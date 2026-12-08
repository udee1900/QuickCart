
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ''
        },

        category: {
            type: String,
            required: true,
            enum: [
                'Fruits',
                'Vegetables',
                'Clothing',
                'Electronics',
                'Household',
                'Groceries'
            ]
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        image: {
            type: String,
            required: true
        },

        stock: {
            type: Number,
            default: 0,
            min: 0
        },

        isAvailable: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Product', productSchema);
