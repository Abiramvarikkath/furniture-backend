
import bcrypt from "bcrypt";
import pkg from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "./model/register.model.js";
import Product from "./model/prodect.js";
import Order from "./model/order.js";
import Cart from "./model/Cart.js";
import Category from "./model/Category.js";

const { sign } = pkg;



export const register = async (req, res) => {
  try {
    const { name, email, username, password, state, pincode, number, place } = req.body;

    
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

   
    const hashedPassword = await bcrypt.hash(password, 10);

   
    const user = new User({
      name,
      email,
      username,
      password: hashedPassword,
      state,
      pincode,
      number,
      place,
    });
    await user.save();

    
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      state: user.state,
      pincode: user.pincode,
      number: user.number,
      place: user.place,
    };

    res.status(201).json({ message: "User registered successfully", user: userData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

   
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

   
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      state: user.state,
      pincode: user.pincode,
      number: user.number,
      place: user.place,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    res.json({
      message: "Login successful",
      user: userData,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User fetched successfully", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const updates = { ...req.body };

    
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    const user = await User.findByIdAndUpdate(id, updates, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out successfully" });
};

export const addProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock, createdBy } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;

   
    if (category) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
    }

    const product = new Product({
      name,
      description,
      price,
      image,
      category, 
      stock,
      createdBy: createdBy || null,
    });

    await product.save();

    res.status(201).json({
      message: "Product added successfully",
      product,
    });
  } catch (err) {
    console.error("Error adding product:", err);
    res.status(500).json({ error: err.message });
  }
};


export const getAllProducts = async (req, res) => {
  try {
    const { category } = req.query; 

    let filter = {};
    if (category) {
      
      const categoryDoc = await Category.findOne({ name: category });
      if (categoryDoc) {
        filter.category = categoryDoc._id;
      } else {
        return res.status(404).json({ message: "Category not found", products: [] });
      }
    }

    const products = await Product.find(filter)
      .populate("createdBy", "name email")
      .populate("category", "name description");

    res.status(200).json({ message: "Products fetched", products });
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ error: err.message });
  }
};



export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("category", "name description isActive"); 

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.status(200).json({ message: "Product fetched", product });
  } catch (err) {
    console.error("Error fetching product:", err);
    res.status(500).json({ error: err.message });
  }
};


export const updateProduct = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (req.file) {
      updates.image = `/uploads/${req.file.filename}`;
    }

    
    if (updates.category) {
      const categoryExists = await Category.findById(updates.category);
      if (!categoryExists) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
    }

    delete updates.createdBy; 

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    })
      .populate("createdBy", "name email")
      .populate("category", "name description isActive"); 

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.status(200).json({ message: "Product updated successfully", product });
  } catch (err) {
    console.error("Error updating product:", err);
    res.status(500).json({ error: err.message });
  }
};


export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(200).json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error("Error deleting product:", err);
    res.status(500).json({ error: err.message });
  }
};


export const createOrder = async (req, res) => {
  try {
    const { orderId, user, items, shippingAddress } = req.body;

    if (!user) {
      return res.status(400).json({ error: "User ID is required" });
    }

    
    let totalAmount = 0;
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) return res.status(404).json({ message: "Product not found" });
      totalAmount += product.price * item.quantity;
    }

    
    const order = new Order({
      orderId,
      user,
      items,
      totalAmount,
      shippingAddress,
    });

    await order.save();

    
    await Cart.deleteMany({ user, status: "open" });

    

    res.status(201).json({ message: "Order created successfully", order });
  } catch (err) {
    console.error("Order creation error:", err);
    res.status(500).json({ error: err.message });
  }
};
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")       
      .populate("items.product", "name");    

    const formattedOrders = orders.map(order => {
      
      const userData = order.user
        ? {
            id: order.user._id.toString(),  
            name: order.user.name,
            email: order.user.email
          }
        : {
            id: 'deleted',
            name: '[Deleted User]',
            email: 'N/A'
          };

      
      const items = order.items.map(item => {
        const product = item.product;
        return {
          productId: product ? product._id.toString() : 'deleted',
          productName: product ? product.name : '[Deleted Product]',
          quantity: item.quantity,
          price: item.price
        };
      });

      return {
        _id: order._id.toString(),
        orderId: order.orderId,
        orderDate: order.orderDate,
        totalAmount: order.totalAmount,
        status: order.status,
        shippingAddress: order.shippingAddress,
        user: userData,
        items
      };
    });

    res.status(200).json({ message: "All orders fetched", orders: formattedOrders });
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
};


export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name email")
      .populate("items.product", "name price");

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.status(200).json({ message: "Order fetched successfully", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.status(200).json({ message: "Order status updated", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.status(200).json({ message: "Order deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const getOrdersByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    
    const orders = await Order.find({ user: userId })
      .populate("items.product", "name price image")
      .populate("user", "name email");

    if (!orders.length) {
      return res.status(404).json({ message: "No orders found for this user" });
    }

    res.status(200).json({
      message: "Orders fetched successfully",
      orders,
    });
  } catch (err) {
    console.error("Error fetching user orders:", err);
    res.status(500).json({ error: err.message });
  }
};



export const addToCart = async (req, res) => {
  try {
    const { productId, quantity, userId } = req.body;

    if (!userId || !productId) {
      return res.status(400).json({ message: "User ID and Product ID are required" });
    }

    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    
    let cartItem = await Cart.findOne({ user: userId, "items.product": productId });

    if (cartItem) {
      
      const itemIndex = cartItem.items.findIndex(
        (item) => item.product.toString() === productId
      );
      cartItem.items[itemIndex].quantity += quantity;

      await cartItem.save();

      return res.status(200).json({
        message: "Cart item quantity updated successfully",
        cart: cartItem,
      });
    }

   
    const newCart = new Cart({
      user: userId,
      items: [
        {
          product: productId,
          quantity,
          price: product.price,
        },
      ],
    });

    await newCart.save();

    res.status(201).json({
      message: "Product added to cart successfully",
      cart: newCart,
    });
  } catch (error) {
    console.error("Add to Cart Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserCart = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

   
    const carts = await Cart.find({ user: userId })
      .populate("items.product") 
      .sort({ createdAt: -1 });

    if (!carts || carts.length === 0) {
      return res.status(200).json({ message: "No cart items found for this user" });
    }

    res.status(200).json({ carts });
  } catch (error) {
    console.error("Get User Cart Error:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};




export const removeCartItem = async (req, res) => {
  try {
    const { cartId } = req.params;

    
    const deletedCart = await Cart.findByIdAndDelete(cartId);

    if (!deletedCart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    res.status(200).json({ message: "Cart deleted successfully" });
  } catch (err) {
    console.error("Remove Cart Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};




export const updateCartItemQuantity = async (req, res) => {
  try {
    const { cartId, productId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1" });
    }

    const cart = await Cart.findById(cartId);
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const item = cart.items.find(item => item.product.toString() === productId);
    if (!item) {
      return res.status(404).json({ message: "Product not found in cart" });
    }

    item.quantity = quantity;
    await cart.save();

    res.status(200).json({ message: "Quantity updated successfully", cart });
  } catch (err) {
    console.error("Update Cart Item Quantity Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const createCategory = async (req, res) => {
  try {
    const { name, description, isActive } = req.body;

    const existing = await Category.findOne({ name });
    if (existing) {
      return res.status(400).json({ message: "Category already exists" });
    }

    const category = await Category.create({ name, description, isActive });
    res.status(201).json({ message: "Category created successfully", category });
  } catch (error) {
    console.error("Error creating category:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.status(200).json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


export const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category)
      return res.status(404).json({ message: "Category not found" });

    res.status(200).json(category);
  } catch (error) {
    console.error("Error fetching category:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


export const updateCategory = async (req, res) => {
  try {
    const { name, description, isActive } = req.body;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, description, isActive },
      { new: true }
    );

    if (!category)
      return res.status(404).json({ message: "Category not found" });

    res.status(200).json({ message: "Category updated successfully", category });
  } catch (error) {
    console.error("Error updating category:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category)
      return res.status(404).json({ message: "Category not found" });

    res.status(200).json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};