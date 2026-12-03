const express = require('express');
const publicMediaController = require('../controllers/publicMediaController');

const router = express.Router();

router.get('/building-team/:name', publicMediaController.getBuildingTeamImage);
router.get('/avatars/:userId', publicMediaController.getAvatar);

module.exports = router;
