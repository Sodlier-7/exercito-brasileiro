const express = require("express");

// Load integrations before starting index.js, so the OAuth routes are registered
// before the Express application begins listening.
require("./roblox-oauth.js");
require("./legal-pages.js");
require("./dashboard-ui.js");

require("./index.js");
