
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');

async function resetPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected!');

        const email = 'udaytest@gmail.com';

        // Set your new password here
        const newPassword = 'QuickCart@2026';

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        const user = await User.findOneAndUpdate(
            { email },
            { password: hashedPassword },
            { new: true }
        );

        if (!user) {
            console.log('Account not found!');
            return;
        }

        console.log('Password reset successful!');
        console.log('Your account role:', user.role);

    } catch (error) {
        console.log('Error:', error.message);
    } finally {
        await mongoose.disconnect();
    }
}

resetPassword();
