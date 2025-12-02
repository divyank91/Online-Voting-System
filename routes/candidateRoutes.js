const express = require('express');
const router = express.Router();
const User = require('../models/user'); // Import the Person model
const Candidate = require('../models/candidate'); // Import the Person model
const {jwtAuthMiddleware, generateToken} = require('../jwt');

const checkAdminRole = async (userID) => {
  try {
    const user = await User.findById(userID);
    return user.role === 'admin';

  } catch (error) {
    return false;
  }
}

// POST route to add a candidate
router.post('/', jwtAuthMiddleware, async (req, res) => {
  try{
    if(! await checkAdminRole(req.user.id)) {
      return res.status(403).json({message: 'User is not admin'});
    }
    const data = req.body; // Assuming the request body contains the candidate data

    // Create a new User document using the Mongoose model
    const newCandidate = new Candidate(data);

    // Save the new User to the database
    const response = await newCandidate.save();
    console.log("Data saved");

    res.status(200).json({response: response});
  } catch (error) {
    console.error("Error saving data:", error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


router.put('/:candidateID', jwtAuthMiddleware, async (req, res) => {
    try {
        if(!checkAdminRole(req.user.id)) {
          return res.status(403).json({message: 'User is not admin'});
        }
        const candidateId = req.params.candidateID; // Extract candidate ID from URL parameters
        const updateCandidateData = req.body; // Assuming the request body contains the updated data

        const response = await Candidate.findByIdAndUpdate(candidateId, updateCandidateData, { 
            new: true,
            runValidators: true // Run mongoose validation
        });
        if(!response) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        console.log("Candidate Data updated");
        res.status(200).json(response);
    } catch(error) {
        console.log(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.delete('/:candidateID', jwtAuthMiddleware, async (req, res) => {
    try {
        if(!checkAdminRole(req.user.id)) {
          return res.status(403).json({message: 'User is not admin'});
        }
        const candidateId = req.params.candidateID; // Extract candidate ID from URL parameters

        const response = await Candidate.findByIdAndDelete(candidateId);
        if(!response) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        console.log("Candidate Deleted");
        res.status(200).json(response);
    } catch(error) {
        console.log(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Voting
router.post('/vote/:candidateID', jwtAuthMiddleware, async (req, res) => {
  // admin cannot vote
  // user can vote only once

  const candidateID = req.params.candidateID;
  const userId = req.user.id;

  try {
      // Find the candidate by document with the given ID
      const candidate = await Candidate.findById(candidateID);
      if(!candidate) {
        return res.status(404).json({message: "Candidate not found"});
      }
      
      const user = await User.findById(userId);
      if(!user) {
        return res.status(404).json({message: "User not found"});
      }

      if(user.role === 'admin') {
        return res.status(403).json({message: "Admin cannot vote"});
      }

      if(user.hasVoted) {
        return res.status(403).json({message: "User has already voted"});
      }

      // Update the candidate document to record the vote
      candidate.votes.push({user: userId});
      candidate.voteCount += 1;
      await candidate.save();

      // Update the user document to indicate that the user has voted
      user.hasVoted = true;
      await user.save();

      res.status(200).json({message: "Vote recorded successfully"});
      
  } catch (error) {
    console.error("Error recording vote:", error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Vote Count
router.get('/vote/count', async (req, res) => {
  try {
    const candidates = await Candidate.find().sort({voteCount: 'desc'});

    // Map the candidates to include only name, party, and voteCount
    const result = candidates.map((data) => {
      return {
        name: data.name,
        party: data.party,
        voteCount: data.voteCount
      }
    });

    return res.status(200).json(result);

  } catch(error) {
    console.error("Error fetching vote count:", error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Get List of all candidates with only name and party fields
router.get('/', async (req, res) => {
    try {
        // Find all candidates and select only the name and party fields, excluding _id
        const candidates = await Candidate.find({}, 'name party -_id');

        // Return the list of candidates
        res.status(200).json(candidates);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});


module.exports = router;