const mongoose = require("mongoose");

mongoose
  .connect("mongodb+srv://loyaltyapp_admin:LoyaltyAppAdmin25@cluster0.fz4z8ku.mongodb.net/loyaltyapp?retryWrites=true&w=majority&appName=Cluster0"
  )
  .then(() => {
    console.log("CONNECTED");
    process.exit(0);
  })
  .catch((err) => {
    console.error("FAILED");
    console.error(err);
    process.exit(1);
  });