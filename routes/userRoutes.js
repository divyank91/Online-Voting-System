const express = require('express');
const router = express.Router();
const User = require('./../models/user'); // Import the Person model
const {jwtAuthMiddleware, generateToken} = require('./../jwt');

// POST route to add a person
router.post('/signup', async (req, res) => {
  try{
    const data = req.body; // Assuming the request body contains the person data

    // Create a new User document using the Mongoose model
    const newUser = new User(data);

    // Save the new User to the database
    const response = await newUser.save();
    console.log("Data saved");

    const payload = {
      id: response.id
    }

    console.log("Payload is: ", JSON.stringify(payload));
    // Generate JWT token
    const token = generateToken(payload);
    console.log("Token is: ", token);

    res.status(200).json({response: response, token: token});

  } catch (error) {
    console.error("Error saving data:", error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Login Route
router.post('/login', async(req, res) => {
  try {
      // Extract the aadharCardNumber and password
      const {aadharCardNumber, password} = req.body;

      // Find the user by aadharCardNumber if he/she is even in the database or not
      const user = await User.findOne({aadharCardNumber: aadharCardNumber});

      // If user does not exists or password does not match, return error
      if(!user || !(await user.comparePassword(password))) {
        return res.status(401).json({error: "Invalid aadharCardNumber or password"});
      }

      // Generate token
      const payload = {
        id: user.id,
      }
      const token = generateToken(payload);

      // Return token as response
      res.json({token});

  } catch (error) {
        console.error(error);
        res.status(500).json({error: "Internal Server Error"});

  }
})

// Profile route
router.get('/profile', jwtAuthMiddleware, async (req, res) => {
  try {
      const userData = req.user; // Extract user data from the request object
      const userId = userData.id;
      const user = await User.findById(userId);
      res.status(200).json(user);
  } catch (error) {
      console.error(error);
      res.status(500).json({error: "Internal Server Error"});
  }
});


router.put('/profile/password', jwtAuthMiddleware, async (req, res) => {
    try {
        const userId = req.user; // Extract user ID from the token
        const { currentPassword, newPassword } = req.body; // Extract current and new passwords from request body

        // Find the user by userID
        const user = await User.findById(userId);

        // If password does not match, return error
        if(!(await user.comparePassword(currentPassword))) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        // Update the user's password
        user.password = newPassword;
        await user.save();
        console.log("Password updated");
        res.status(200).json({ message: "Password updated successfully" });
    } catch(error) {
        console.log(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});


module.exports = router;