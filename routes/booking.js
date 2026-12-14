
const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");

const { isLoggedIn } = require("../middleware.js");

// MY BOOKINGS PAGE
router.get("/my", isLoggedIn, wrapAsync(async (req, res) => {

    const bookings = await Booking.find({
        guest: req.user._id
    })
    .populate("listing")
    .sort({ createdAt: -1 });

    res.render("bookings/myBookings.ejs", { bookings });

}));

// RENDER BOOKING FORM
router.get("/:listingId/new", isLoggedIn, wrapAsync(async (req, res) => {

    const { listingId } = req.params;

    const listing = await Listing.findById(listingId);

    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    res.render("bookings/new.ejs", { listing });

}));

// CREATE BOOKING REQUEST
router.post("/:listingId", isLoggedIn, wrapAsync(async (req, res) => {

    const { listingId } = req.params;
    const { checkIn, checkOut, guests } = req.body;

    const listing = await Listing.findById(listingId);

    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    const startDate = new Date(checkIn);
    const endDate = new Date(checkOut);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
        isNaN(startDate.getTime()) ||
        isNaN(endDate.getTime()) ||
        startDate < today ||
        endDate <= startDate
    ) {
        req.flash("error", "Please select valid booking dates!");
        return res.redirect(`/bookings/${listingId}/new`);
    }

    const guestCount = Number(guests);

    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
        req.flash("error", "Please enter a valid number of guests!");
        return res.redirect(`/bookings/${listingId}/new`);
    }

    const nights = Math.ceil(
        (endDate - startDate) / (1000 * 60 * 60 * 24)
    );

    const totalPrice = nights * listing.price;

    const newBooking = new Booking({
        listing: listingId,
        guest: req.user._id,
        checkIn: startDate,
        checkOut: endDate,
        guests: guestCount,
        totalPrice: totalPrice
    });

    await newBooking.save();

req.flash("success", "Your booking request has been submitted successfully!");
res.redirect("/listings");

}));

module.exports = router;
