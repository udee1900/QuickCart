
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const {
    verifyToken,
    verifyAdmin
} = require('../middleware/authMiddleware');

const router = express.Router();

// VIEW ALL PRODUCTS - Anyone can view
router.get('/', async (req, res) => {
    try {
        const products = await Product.find().sort({
            createdAt: -1
        });

        res.status(200).json(products);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch products',
            error: error.message
        });
    }
});

// VIEW ONE PRODUCT - Anyone can view
router.get('/:id', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.status(200).json(product);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch product',
            error: error.message
        });
    }
});

// ADD PRODUCT - Admin only
router.post('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const {
            name,
            description,
            category,
            price,
            image,
            stock
        } = req.body;

        if (!name || !category || price === undefined || !image) {
            return res.status(400).json({
                message: 'Name, category, price and image are required'
            });
        }

        const product = new Product({
            name,
            description,
            category,
            price,
            image,
            stock
        });

        await product.save();

        res.status(201).json({
            message: 'Product added successfully',
            product
        });

    } catch (error) {
        res.status(400).json({
            message: 'Failed to add product',
            error: error.message
        });
    }
});

// UPDATE PRODUCT - Admin only
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.status(200).json({
            message: 'Product updated successfully',
            product
        });

    } catch (error) {
        res.status(400).json({
            message: 'Failed to update product',
            error: error.message
        });
    }
});

// DELETE PRODUCT - Admin only
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }

        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.status(200).json({
            message: 'Product deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete product',
            error: error.message
        });
    }
});

module.exports = router;
