
import express from "express";
import * as user from "../requesthandler.js";  
import Auth from "../middleware/Auth.js";
// import Auth from "../middleware/Auth.js";
import upload from "../middleware/Upload.js";

const router = express.Router();

import dotenv from "dotenv";
dotenv.config();


router.post("/register", user.register);
router.post("/login", user.login);


router.post("/logout", Auth, user.logout);
router.get("/user/:id", user.getUserById); // Fetch user by ID
router.put("/user/:id", user.updateProfile); // Edit user profile
router.post("/add", upload.single("image"), user.addProduct);
router.get("/getall", user.getAllProducts);
router.get("/product/:id", user.getProductById);
// Instead of just router.put("/updateproduct/:id", user.updateProduct);
router.put("/updateproduct/:id", upload.single("image"), user.updateProduct);

router.delete("/deleteproduct/:id", user.deleteProduct);
router.post("/createorder", user.createOrder);
router.get("/getallorder", user.getAllOrders);
router.get("/getorder/:id", user.getOrderById);
router.put("/updateorderstatus/:id", user.updateOrderStatus);
router.delete("/deleteorder/:id", user.deleteOrder);
router.get("/orders/user/:userId", user.getOrdersByUserId);
router.post("/addcart", user.addToCart);
router.get("/cart/:userId", user.getUserCart);
router.delete("/cart/:cartId/item/:productId", user.removeCartItem);
// Update quantity of a cart item
router.patch("/cart/:cartId/item/:productId", user.updateCartItemQuantity);
router.post("/addcategory", user.createCategory);
router.get("/getcategory", user.getCategories);
router.put("/category/:id", user.updateCategory);
router.delete("/category/:id", user.deleteCategory);


export default router;
