const express = require('express');
const publicMediaController = require('../controllers/publicMediaController');

const router = express.Router();

router.get('/building-team/:name', publicMediaController.getBuildingTeamImage);

module.exports = router;
