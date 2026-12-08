
const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('./models/Product');

const image = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&q=80`;

const productData = [
  // FRUITS
  ['Apples', 'Fruits', 150, 'photo-1560806887-1e4cd0b6cbd6'],
  ['Bananas', 'Fruits', 50, 'photo-1571771894821-ce9b6c11b08e'],
  ['Oranges', 'Fruits', 80, 'photo-1547514701-42782101795e'],
  ['Mangoes', 'Fruits', 120, 'photo-1553279768-865429fa0078'],
  ['Grapes', 'Fruits', 90, 'photo-1537640538966-79f369143f8f'],
  ['Watermelon', 'Fruits', 60, 'photo-1563114773-84221bd62daa'],
  ['Pineapple', 'Fruits', 70, 'photo-1550258987-190a2d41a8ba'],
  ['Papaya', 'Fruits', 55, 'photo-1517282009859-f000ec3b26fe'],
  ['Strawberries', 'Fruits', 180, 'photo-1464965911861-746a04b4bca6'],
  ['Pomegranate', 'Fruits', 140, 'photo-1541344999736-83eca272f6fc'],

  // VEGETABLES
  ['Tomatoes', 'Vegetables', 40, 'photo-1546094096-0df4bcaaa337'],
  ['Potatoes', 'Vegetables', 30, 'photo-1518977676601-b53f82aba655'],
  ['Onions', 'Vegetables', 35, 'photo-1508747703725-719777637510'],
  ['Carrots', 'Vegetables', 45, 'photo-1445282768818-728615cc910a'],
  ['Cabbage', 'Vegetables', 30, 'photo-1594282486552-05b4d80fbb9f'],
  ['Cauliflower', 'Vegetables', 40, 'photo-1568584711271-6c929fb49b60'],
  ['Brinjal', 'Vegetables', 35, 'photo-1659261200824-7e4d80b8f44e'],
  ['Green Chillies', 'Vegetables', 25, 'photo-1588252303782-cb80119abd6d'],
  ['Cucumber', 'Vegetables', 30, 'photo-1604977042946-1eecc30f269e'],
  ['Broccoli', 'Vegetables', 90, 'photo-1459411621453-7b03977f4bfc'],

  // CLOTHING
  ['Men T-Shirt', 'Clothing', 399, 'photo-1521572163474-6864f9cf17ab'],
  ['Women Dress', 'Clothing', 799, 'photo-1539008835657-9e8e9680c956'],
  ['Jeans', 'Clothing', 999, 'photo-1542272604-787c3835535d'],
  ['Hoodie', 'Clothing', 699, 'photo-1556821840-3a63f95609a7'],
  ['Jacket', 'Clothing', 1299, 'photo-1551028719-00167b16eac5'],
  ['Saree', 'Clothing', 1499, 'photo-1610030469983-98e550d6193c'],
  ['Kurta', 'Clothing', 599, 'photo-1597983073493-88cd35cf93e4'],
  ['Shirt', 'Clothing', 549, 'photo-1596755094514-f87e34085b2c'],
  ['Shorts', 'Clothing', 349, 'photo-1591195853828-11db59a44f6b'],
  ['Sweater', 'Clothing', 899, 'photo-1576566588028-4147f3842f27'],

  // ELECTRONICS
  ['Smartphone', 'Electronics', 14999, 'photo-1511707171634-5f897ff02aa9'],
  ['Laptop', 'Electronics', 45999, 'photo-1496181133206-80ce9b88a853'],
  ['Headphones', 'Electronics', 999, 'photo-1505740420928-5e560c06d30e'],
  ['Smart Watch', 'Electronics', 1999, 'photo-1523275335684-37898b6baf30'],
  ['Keyboard', 'Electronics', 799, 'photo-1587829741301-dc798b83add3'],
  ['Mouse', 'Electronics', 399, 'photo-1527814050087-3793815479db'],
  ['Bluetooth Speaker', 'Electronics', 1499, 'photo-1608043152269-423dbba4e7e1'],
  ['Camera', 'Electronics', 25999, 'photo-1516035069371-29a1b244cc32'],
  ['Tablet', 'Electronics', 12999, 'photo-1544244015-0df4b3ffc6b0'],
  ['Power Bank', 'Electronics', 999, 'photo-1609091839311-d5365f9ff1c5'],

  // HOUSEHOLD
  ['Dinner Plates', 'Household', 299, 'photo-1578749556568-bc2c40e68b61'],
  ['Water Bottle', 'Household', 199, 'photo-1602143407151-7111542de6e8'],
  ['Cooking Pan', 'Household', 599, 'photo-1556911220-bff31c812dba'],
  ['Bedsheet', 'Household', 499, 'photo-1631679706909-1844bbd07221'],
  ['Pillow', 'Household', 299, 'photo-1631049307264-da0ec9d70304'],
  ['Wall Clock', 'Household', 399, 'photo-1563861826100-9cb868fdbe1c'],
  ['Storage Box', 'Household', 249, 'photo-1601972599720-36938d4ecd31'],
  ['Table Lamp', 'Household', 699, 'photo-1507473885765-e6ed057f782c'],
  ['Mop', 'Household', 199, 'photo-1581578731548-c64695cc6952'],
  ['Dustbin', 'Household', 299, 'photo-1532996122724-e3c354a0b15b'],

  // GROCERIES
  ['Rice', 'Groceries', 250, 'photo-1586201375761-83865001e31c'],
  ['Wheat Flour', 'Groceries', 60, 'photo-1627485937980-221c88ac04f9'],
  ['Sugar', 'Groceries', 45, 'photo-1581441363689-1f3c3c414635'],
  ['Cooking Oil', 'Groceries', 150, 'photo-1474979266404-7eaacbcd87c5'],
  ['Milk', 'Groceries', 30, 'photo-1563636619-e9143da7973b'],
  ['Eggs', 'Groceries', 70, 'photo-1518569656558-1f25e69d93d7'],
  ['Tea Powder', 'Groceries', 120, 'photo-1544787219-7f47ccb76574'],
  ['Coffee Powder', 'Groceries', 180, 'photo-1559525839-b184a4d698c7'],
  ['Salt', 'Groceries', 25, 'photo-1518110925495-5fe2fda0442b'],
  ['Biscuits', 'Groceries', 35, 'photo-1558961363-fa8fdf82db35']
];

const products = productData.map(([name, category, price, imageId]) => ({
  name,
  category,
  price,
  image: image(imageId),
  description: `Quality ${name}`,
  stock: 50,
  isAvailable: true
}));

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected!');

    await Product.deleteMany({});
    await Product.insertMany(products);

    console.log('Successfully added all 60 QuickCart products!');
  } catch (error) {
    console.log('Error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
