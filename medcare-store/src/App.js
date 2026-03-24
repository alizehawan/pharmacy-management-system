import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link,useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <h1 className="error-message">Something went wrong.</h1>;
    }
    return this.props.children;
  }
}
function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      console.log('Parsed user from localStorage:', parsedUser);
      setUser(parsedUser);
    }
  }, []);

  return (
    <Router>
      <ErrorBoundary>
        <div className="app">
          <Navbar user={user} setUser={setUser} />
          <Routes>
            <Route path="/" element={<Home user={user} />} />
            <Route path="/medications" element={<MedicationsPage user={user} />} />
            <Route path="/wellness" element={<WellnessAndBeauty user={user} />} />
            <Route path="/devices" element={<DevicesAndInjectables user={user} />} />
            <Route path="/cart" element={<CartPage user={user} />} />
            <Route path="/profile" element={<UserProfile user={user} />} />
            <Route path="/prescriptions" element={<PrescriptionsPage user={user} />} />
            <Route path="/login" element={<Login setUser={setUser} />} />
            <Route path="/register" element={<Register setUser={setUser} />} />
            <Route path="/employee" element={<EmployeeDashboard user={user} />} />
            {/* Customer order history route */}
            <Route path="/orders" element={<CustomerOrderHistory user={user} />} />
            {/* Order details route */}
            <Route path="/orders/:orderId" element={<OrderDetails user={user} />} />
          </Routes>
        </div>
      </ErrorBoundary>
    </Router>
  );
}
function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">HealthCare Pharmacy</Link>
      </div>
      <div className="navbar-links">
        <Link to="/">Homepage</Link>
        <Link to="/medications">Medications</Link>
        <Link to="/wellness">Wellness & Beauty</Link>
        <Link to="/devices">Devices & Injectables</Link>
        {user ? (
          <>
            <Link to={user.role === 'customer' ? '/profile' : '/employee'}>{user.name}</Link>
            <Link to="/cart">Cart</Link>
            {/* Show Order History link for all roles */}
            <Link to="/orders">Order History</Link>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
        <Link to="/prescriptions" className="upload-btn">Upload Prescription</Link>
      </div>
    </nav>
  );
}
function Home({ user }) {
  return (
    <div className="home">
      <div className="hero-banner">
        <h1>HealthCare Pharmacy</h1>
        <h2>Better Health, One Click Away</h2>
        <h2>Ab Ghar Bethey!</h2>
        <Link to="/medications">
          <button className="order-btn">Order Your Medicines Now!</button>
        </Link>
        <p className="discount">Up to 10% OFF</p>
      </div>
      <FeaturedCategories />
    </div>
  );
}

function FeaturedCategories() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/medicines/search');
        const uniqueCategories = [...new Set(response.data.map(item => item.Category))];
        setCategories(uniqueCategories.map(cat => ({
          Category: cat,
          Med_Count: response.data.filter(item => item.Category === cat).length
        })));
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    fetchCategories();
  }, []);

  return (
    <div className="featured-categories">
      <h3>Featured Categories</h3>
      <div className="category-grid">
        {categories.slice(0, 6).map((category, index) => (
          <div key={index} className="category-card">
            <h4>{category.Category}</h4>
            <p>{category.Med_Count} medicines</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MedicationsPage({ user }) {
  const [filteredMeds, setFilteredMeds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchMedications = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/medicines/search');
        setFilteredMeds(response.data);
        const uniqueCategories = [...new Set(response.data.map(item => item.Category))];
        setCategories(['All', ...uniqueCategories]);
      } catch (error) {
        console.error('Error fetching medications:', error);
      }
    };
    fetchMedications();
  }, []);

  useEffect(() => {
    const fetchFilteredMedications = async () => {
      try {
        const params = {};
        if (searchQuery) params.name = searchQuery;
        if (selectedCategory !== 'All') params.category = selectedCategory;
        const response = await axios.get('http://localhost:3001/api/medicines/search', { params });
        setFilteredMeds(response.data);
      } catch (error) {
        console.error('Error filtering medications:', error);
      }
    };
    fetchFilteredMedications();
  }, [searchQuery, selectedCategory]);

  return (
    <div className="medications-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>&gt;</span>
        <Link to="/categories">Categories</Link>
        <span>&gt;</span>
        <span>Medications</span>
      </div>
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search medicines by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>
      <div className="medications-container">
        <div className="sidebar">
          <h3>Medications</h3>
          <ul>
            {categories.map(category => (
              <li
                key={category}
                className={selectedCategory === category ? 'active' : ''}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </li>
            ))}
          </ul>
        </div>
        <div className="medications-list">
          {filteredMeds.length === 0 ? (
            <p>No medicines found</p>
          ) : (
            filteredMeds.map(med => (
              <MedicationCard key={med.Med_ID} medication={med} user={user} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function MedicationCard({ medication, user }) {
  const [quantity, setQuantity] = useState(1);
  const navigate = useNavigate();

  const addToCart = async () => {
    if (!user || user.role !== 'customer') {
      alert('Please log in as a customer to add items to the cart');
      navigate('/login');
      return;
    }
    try {
      const response = await axios.post('http://localhost:3001/api/cart/add', {
        userID: user.id,
        medID: medication.Med_ID,
        quantity
      });
      if (response.data.message === 'Item added to cart') {
        alert('Item added to cart successfully!');
        navigate('/cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to add item to cart');
    }
  };

  return (
    <div className="medication-card">
      <img
        src={medication.Image_URL || 'https://via.placeholder.com/150?text=Medicine'}
        alt={medication.Med_Name}
        className="medication-image"
      />
      <h4>{medication.Med_Name}</h4>
      <div className="price-section">
        <span className="price">Rs. {medication.Med_Price}</span>
        {medication.Prescription_Required === 1 && (
          <span className="prescription">Prescription Required</span>
        )}
      </div>
      <div className="medication-details">
        <p><strong>Description:</strong> {medication.Description || 'N/A'}</p>
        <p><strong>Usage:</strong> {medication.Usage_Instructions || 'N/A'}</p>
        <p><strong>Side Effects:</strong> {medication.Side_Effects || 'N/A'}</p>
        <p><strong>Storage:</strong> {medication.Storage_Instructions || 'N/A'}</p>
        <p><strong>Manufacturer:</strong> {medication.Manufacturer || 'N/A'}</p>
        <p><strong>Expiry:</strong> {medication.Expiry_Date ? new Date(medication.Expiry_Date).toLocaleDateString() : 'N/A'}</p>
      </div>
      <div className="quantity-control">
        <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
        <span>{quantity}</span>
        <button onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>
      <button className="add-to-cart" onClick={addToCart}>Add To Cart</button>
    </div>
  );
}

function Login({ setUser }) {
  const [isEmployee, setIsEmployee] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isEmployee ? '/api/auth/employee/login' : '/api/auth/customer/login';
      const response = await axios.post(`http://localhost:3001${endpoint}`, { email, password });
      console.log('Login response:', response.data); // Debug
      const userData = {
        id: response.data.userId || response.data.id,
        name: response.data.name,
        email: response.data.email,
        role: isEmployee ? (response.data.role || 'employee') : 'customer'
      };
      console.log('Constructed userData:', userData); // Debug
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      navigate(isEmployee ? '/employee' : '/profile');
    } catch (error) {
      console.error('Login error:', error.response?.data || error);
      alert(error.response?.data?.error || 'Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="login-page">
      <h2>{isEmployee ? 'Employee Login' : 'Customer Login'}</h2>
      <div className="login-form">
        <label>
          <input
            type="checkbox"
            checked={isEmployee}
            onChange={() => setIsEmployee(!isEmployee)}
          />
          Employee Login
        </label>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button onClick={handleLogin}>Login</button>
        <Link to="/register">Don't have an account? Register</Link>
      </div>
    </div>
  );
}

function Register({ setUser }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    age: '',
    sex: 'Male'
  });
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:3001/api/auth/customer/register', formData);
      const userData = {
        id: response.data.userId || response.data.id,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        role: 'customer'
      };
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      navigate('/profile');
    } catch (error) {
      console.error('Registration error:', error.response?.data || error);
      alert(error.response?.data?.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="register-page">
      <h2>Customer Registration</h2>
      <div className="register-form">
        <input
          type="text"
          name="firstName"
          placeholder="First Name"
          value={formData.firstName}
          onChange={handleChange}
        />
        <input
          type="text"
          name="lastName"
          placeholder="Last Name"
          value={formData.lastName}
          onChange={handleChange}
        />
        <input
          type="email"
          name="email"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
        />
        <input
          type="tel"
          name="phone"
          placeholder="Phone"
          value={formData.phone}
          onChange={handleChange}
        />
        <input
          type="text"
          name="address"
          placeholder="Address"
          value={formData.address}
          onChange={handleChange}
        />
        <input
          type="number"
          name="age"
          placeholder="Age"
          value={formData.age}
          onChange={handleChange}
        />
        <select name="sex" value={formData.sex} onChange={handleChange}>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <button onClick={handleRegister}>Register</button>
      </div>
    </div>
  );
}


function CartPage({ user }) {
  const [cartItems, setCartItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [prescriptionID, setPrescriptionID] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchCart = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`http://localhost:3001/api/cart/${user.id}`);
      console.log('Cart API response:', response.data); // Debug API response

      // Validate cart items
      const validItems = response.data.items.filter(
        (item) =>
          item.Item_Type &&
          ['Medicine', 'Device', 'WellBeingProduct'].includes(item.Item_Type) &&
          item.Item_ID &&
          item.Item_Name &&
          item.Quantity &&
          item.Item_Price &&
          item.Total_Price
      );

      if (response.data.items.length !== validItems.length) {
        console.warn(
          'Invalid cart items filtered out:',
          response.data.items.filter((item) => !validItems.includes(item))
        );
      }

      setCartItems(validItems);

      // Calculate total client-side as a fallback if totalBill is missing or invalid
      const calculatedTotal = validItems.reduce(
        (sum, item) => sum + item.Total_Price,
        0
      );
      setTotal(response.data.totalBill || calculatedTotal);
    } catch (error) {
      console.error('Error fetching cart:', error.response?.data || error);
      setError('Failed to load cart. Please try again.');
      setCartItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
    const fetchAddresses = async () => {
      try {
        const response = await axios.get(`http://localhost:3001/api/users/${user.id}/addresses`);
        setAddresses(response.data);
        if (response.data.length > 0) {
          setSelectedAddress(response.data[0].Address_ID);
        }
      } catch (error) {
        console.error('Error fetching addresses:', error);
      }
    };
    if (user) fetchAddresses();
  }, [user]);

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedAddress) {
      alert('Please select a delivery address');
      return;
    }
    if (cartItems.length === 0) {
      alert('Your cart is empty');
      return;
    }
    try {
      const formattedItems = cartItems.map((item) => ({
        Item_Type: item.Item_Type,
        Item_ID: item.Item_ID,
        Quantity: item.Quantity,
        Item_Price: item.Item_Price,
        Total_Price: item.Total_Price,
      }));
      const response = await axios.post('http://localhost:3001/api/sales', {
        userID: user.id,
        items: formattedItems,
        total,
        paymentMethod,
        deliveryAddressID: Number(selectedAddress),
        prescriptionID: prescriptionID ? Number(prescriptionID) : null,
      });
      alert(`Order placed successfully! Estimated delivery: ${response.data.estimatedDelivery}`);
      setCartItems([]);
      setTotal(0);
      navigate('/orders');
    } catch (error) {
      console.error('Error placing order:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to place order. Please try again.');
    }
  };

  return (
    <div className="cart-page">
      <h2>Your Cart</h2>
      {loading && <p>Loading cart...</p>}
      {error && (
        <div className="error-message">
          {error}
          <button onClick={fetchCart} className="retry-btn">
            Retry
          </button>
        </div>
      )}
      {!loading && !error && cartItems.length === 0 && <p>Your cart is empty</p>}
      {!loading && !error && cartItems.length > 0 && (
        <div className="cart-container">
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={`${item.Item_Type}-${item.Item_ID}`} className="cart-item">
                <h4>{item.Item_Name}</h4>
                <p>Type: {item.Item_Type}</p>
                <p>Quantity: {item.Quantity}</p>
                <p>Price: Rs. {item.Item_Price}</p>
                <p>Total: Rs. {item.Total_Price}</p>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <h3>Order Summary</h3>
            <p>Items: {cartItems.length}</p>
            <p>
              Subtotal: Rs.{' '}
              {cartItems
                .reduce((sum, item) => sum + item.Total_Price, 0)
                .toFixed(2)}
            </p>
            <p>Total: Rs. {total.toFixed(2)}</p>
            <select
              value={selectedAddress}
              onChange={(e) => setSelectedAddress(e.target.value)}
            >
              <option value="">Select Delivery Address</option>
              {addresses.map((address) => (
                <option key={address.Address_ID} value={address.Address_ID}>
                  {address.Address_Type}: {address.Address_Line}, {address.City}
                </option>
              ))}
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="Cash">Cash on Delivery</option>
              <option value="Card">Credit/Debit Card</option>
              <option value="Mobile">Mobile Payment</option>
            </select>
            <input
              type="number"
              placeholder="Prescription ID (if required)"
              value={prescriptionID || ''}
              onChange={(e) => setPrescriptionID(e.target.value || null)}
            />
            <button className="checkout-btn" onClick={handleCheckout}>
              Place Order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


function UserProfile({ user }) {
  const [profile, setProfile] = useState(null);
  const [newAddress, setNewAddress] = useState({
    addressType: 'Home',
    addressLine: '',
    city: '',
    postalCode: ''
  });

  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      try {
        const response = await axios.get(`http://localhost:3001/api/users/${user.id}/prescriptions`);
        setProfile(response.data);
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };
    fetchProfile();
  }, [user]);

  const handleAddAddress = async () => {
    if (!newAddress.addressLine || !newAddress.city) {
      alert('Please fill in all required address fields');
      return;
    }
    try {
      await axios.post(`http://localhost:3001/api/users/${user.id}/addresses`, newAddress);
      alert('Address added successfully');
      setNewAddress({ addressType: 'Home', addressLine: '', city: '', postalCode: '' });
    } catch (error) {
      console.error('Error adding address:', error);
      alert('Failed to add address');
    }
  };

  if (!user) return <div className="login-prompt">Please login</div>;

  return (
    <div className="profile-page">
      <h2>User Profile</h2>
      <p><strong>Name:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email}</p>
      <Link to="/prescriptions" className="profile-link">View Prescriptions</Link>
      <div className="address-section">
        <h3>Add New Address</h3>
        <select
          value={newAddress.addressType}
          onChange={(e) => setNewAddress({ ...newAddress, addressType: e.target.value })}
        >
          <option value="Home">Home</option>
          <option value="Work">Work</option>
          <option value="Other">Other</option>
        </select>
        <input
          type="text"
          placeholder="Address Line"
          value={newAddress.addressLine}
          onChange={(e) => setNewAddress({ ...newAddress, addressLine: e.target.value })}
        />
        <input
          type="text"
          placeholder="City"
          value={newAddress.city}
          onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
        />
        <input
          type="text"
          placeholder="Postal Code"
          value={newAddress.postalCode}
          onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
        />
        <button onClick={handleAddAddress}>Add Address</button>
      </div>
    </div>
  );
}

function PrescriptionsPage({ user }) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [file, setFile] = useState(null);
  const [doctorName, setDoctorName] = useState('');
  const [addressType, setAddressType] = useState('Home');

  useEffect(() => {
    if (!user) return;
    const fetchPrescriptions = async () => {
      try {
        const response = await axios.get(`http://localhost:3001/api/users/${user.id}/prescriptions`);
        setPrescriptions(response.data);
      } catch (error) {
        console.error('Error fetching prescriptions:', error);
      }
    };
    fetchPrescriptions();
  }, [user]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file || !user || !doctorName) {
      alert('Please provide all required fields');
      return;
    }
    const formData = new FormData();
    formData.append('prescription', file);
    formData.append('userId', user.id);
    formData.append('doctorName', doctorName);
    formData.append('addressType', addressType);

    try {
      await axios.post('http://localhost:3001/api/prescriptions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Prescription uploaded successfully!');
      const response = await axios.get(`http://localhost:3001/api/users/${user.id}/prescriptions`);
      setPrescriptions(response.data);
      setFile(null);
      setDoctorName('');
      setAddressType('Home');
    } catch (error) {
      console.error('Error uploading prescription:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to upload prescription');
    }
  };

  return (
    <div className="prescriptions-page">
      <h2>Your Prescriptions</h2>
      <div className="upload-section">
        <h3>Upload New Prescription</h3>
        <input
          type="text"
          placeholder="Doctor Name"
          value={doctorName}
          onChange={(e) => setDoctorName(e.target.value)}
        />
        <select
          value={addressType}
          onChange={(e) => setAddressType(e.target.value)}
        >
          <option value="Home">Home</option>
          <option value="Work">Work</option>
          <option value="Other">Other</option>
        </select>
        <input type="file" onChange={handleFileChange} />
        <button onClick={handleUpload}>Upload</button>
      </div>
      <div className="prescriptions-list">
        {prescriptions.map(prescription => (
          <div key={prescription.Prescription_ID} className="prescription-card">
            <h4>Prescription #{prescription.Prescription_ID}</h4>
            <p>Doctor: {prescription.Doctor_Name}</p>
            <p>Uploaded: {new Date(prescription.Upload_Date).toLocaleDateString()}</p>
            <p>Expires: {new Date(prescription.Expiry_Date).toLocaleDateString()}</p>
            <p>Refills: {prescription.Refill_Count}</p>
            {prescription.Prescription_Image && (
              <img src={prescription.Prescription_Image} alt="Prescription" className="prescription-image" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


// Frontend: Updated EmployeeDashboard component
function EmployeeDashboard({ user }) {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [lastWeekSales, setLastWeekSales] = useState([]); // New state for last week sales
  const [lastWeekSalesLoading, setLastWeekSalesLoading] = useState(false); // Loading state
  const [lastWeekSalesError, setLastWeekSalesError] = useState(null); // Error state
  const [stockFilter, setStockFilter] = useState({
    medicineName: '',
    category: ''
  });
  const [stockLoading, setStockLoading] = useState(false);
  const [stockError, setStockError] = useState(null);
  
  // Medicine management state
  const [medicines, setMedicines] = useState([]);
  const [medicineFormMode, setMedicineFormMode] = useState('add');
  const [medicineLoading, setMedicineLoading] = useState(false);
  const [medicineError, setMedicineError] = useState(null);
  const [medicineSuccess, setMedicineSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [medicineFormData, setMedicineFormData] = useState({
    medId: '',
    medName: '',
    medQty: '',
    catId: '',
    medPrice: '',
    locationRack: '',
    minStockLevel: ''
  });

  useEffect(() => {
    if (!user || user.role === 'customer') return;

    const fetchOrders = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/sales/all');
        setOrders(response.data);
      } catch (error) {
        console.error('Error fetching orders:', error);
      }
    };

    const fetchSuppliers = async () => {
      if (user.role === 'admin') {
        try {
          const response = await axios.get('http://localhost:3001/api/suppliers', {
            headers: { user: JSON.stringify(user) }
          });
          setSuppliers(response.data);
        } catch (error) {
          console.error('Error fetching suppliers:', error);
        }
      }
    };

    const fetchCategories = async () => {
      if (user.role === 'admin') {
        try {
          const response = await axios.get('http://localhost:3001/api/categories', {
            headers: { user: JSON.stringify(user) }
          });
          setCategories(response.data);
        } catch (error) {
          console.error('Error fetching categories:', error);
        }
      }
    };

    const fetchLastWeekSales = async () => {
      if (user.role !== 'admin') return;
      setLastWeekSalesLoading(true);
      setLastWeekSalesError(null);
      try {
        const response = await axios.get('http://localhost:3001/api/sales/last-week', {
          headers: { user: JSON.stringify(user) }
        });
        setLastWeekSales(response.data);
      } catch (error) {
        console.error('Error fetching last week sales:', error.response?.data || error);
        setLastWeekSalesError(error.response?.data?.error || 'Failed to fetch last week sales');
        setLastWeekSales([]);
      } finally {
        setLastWeekSalesLoading(false);
      }
    };

    fetchOrders();
    fetchSuppliers();
    fetchCategories();
    fetchLastWeekSales();
  }, [user]);

  // Fetch medicines
  const fetchMedicines = async () => {
    if (!user || user.role !== 'admin') return;
    
    setMedicineLoading(true);
    setMedicineError(null);
    try {
      const response = await axios.get('http://localhost:3001/api/medicines', {
        headers: { user: JSON.stringify(user) }
      });
      setMedicines(response.data);
    } catch (error) {
      console.error('Error fetching medicines:', error.response?.data || error);
      setMedicineError(error.response?.data?.error || 'Failed to fetch medicines');
    } finally {
      setMedicineLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchMedicines();
    }
  }, [user]);

  const fetchStock = async () => {
    if (!user || user.role !== 'admin') return;
    
    console.log('Sending request with user:', user);
    setStockLoading(true);
    setStockError(null);
    try {
      const params = {};
      if (stockFilter.medicineName) params.medicineName = stockFilter.medicineName;
      if (stockFilter.category) params.category = stockFilter.category;
      
      const userHeader = JSON.stringify(user);
      console.log('User header being sent:', userHeader);
      
      const response = await axios.get('http://localhost:3001/api/stock/check', {
        params,
        headers: { 
          'Content-Type': 'application/json',
          'user': userHeader
        }
      });
      setStockItems(response.data);
    } catch (error) {
      console.error('Error fetching stock:', error.response?.data || error);
      setStockError(error.response?.data?.error || 'Failed to fetch stock');
      setStockItems([]);
    } finally {
      setStockLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchStock();
    }
  }, [stockFilter, user]);

  const updateOrderStatus = async (saleId, status) => {
    try {
      await axios.put(`http://localhost:3001/api/sales/${saleId}/status`, {
        deliveryStatus: status,
        employeeID: user.id
      });
      setOrders(orders.map(order =>
        order.OrderID === saleId ? { ...order, Delivery_Status: status } : order
      ));
      alert('Order status updated');
    } catch (error) {
      console.error('Error updating order status:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to update order status');
    }
  };

  const handleStockFilterChange = (e) => {
    setStockFilter({ ...stockFilter, [e.target.name]: e.target.value });
  };

  // Medicine management handlers
  const handleMedicineInputChange = (e) => {
    const { name, value } = e.target;
    setMedicineFormData({ ...medicineFormData, [name]: value });
  };

  const resetMedicineForm = () => {
    setMedicineFormData({
      medId: '',
      medName: '',
      medQty: '',
      catId: '',
      medPrice: '',
      locationRack: '',
      minStockLevel: ''
    });
    setMedicineFormMode('add');
  };

  const handleMedicineSubmit = async (e) => {
    e.preventDefault();
    setMedicineLoading(true);
    setMedicineError(null);
    setMedicineSuccess('');

    const medicineData = {
      medName: medicineFormData.medName,
      medQty: parseInt(medicineFormData.medQty),
      catId: parseInt(medicineFormData.catId),
      medPrice: parseFloat(medicineFormData.medPrice),
      locationRack: medicineFormData.locationRack,
      minStockLevel: parseInt(medicineFormData.minStockLevel)
    };

    try {
      if (medicineFormMode === 'add') {
        await axios.post('http://localhost:3001/api/medicines', medicineData, {
          headers: { user: JSON.stringify(user) }
        });
        setMedicineSuccess('Medicine added successfully');
      } else if (medicineFormMode === 'edit') {
        await axios.put(`http://localhost:3001/api/medicines/${medicineFormData.medId}`, medicineData, {
          headers: { user: JSON.stringify(user) }
        });
        setMedicineSuccess('Medicine updated successfully');
      }
      
      fetchMedicines();
      fetchStock();
      resetMedicineForm();
    } catch (error) {
      console.error('Error saving medicine:', error.response?.data || error);
      setMedicineError(error.response?.data?.error || 'Failed to save medicine');
    } finally {
      setMedicineLoading(false);
    }
  };

  const handleEditMedicine = (medicine) => {
    setMedicineFormData({
      medId: medicine.Med_ID,
      medName: medicine.Med_Name,
      medQty: medicine.Med_Qty.toString(),
      catId: medicine.Cat_ID.toString(),
      medPrice: medicine.Med_Price.toString(),
      locationRack: medicine.Location_Rack,
      minStockLevel: medicine.Min_Stock_Level.toString()
    });
    setMedicineFormMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMedicine = async (medId) => {
    if (!window.confirm('Are you sure you want to delete this medicine?')) {
      return;
    }

    setMedicineLoading(true);
    setMedicineError(null);
    setMedicineSuccess('');

    try {
      await axios.delete(`http://localhost:3001/api/medicines/${medId}`, {
        headers: { user: JSON.stringify(user) }
      });
      setMedicineSuccess('Medicine removed successfully');
      fetchMedicines();
      fetchStock();
    } catch (error) {
      console.error('Error deleting medicine:', error.response?.data || error);
      setMedicineError(error.response?.data?.error || 'Failed to delete medicine');
    } finally {
      setMedicineLoading(false);
    }
  };

  const filteredMedicines = medicines.filter(medicine => 
    medicine.Med_Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.Cat_Name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user || user.role === 'customer') return <div className="access-denied">Access denied</div>;

  return (
    <div className="employee-dashboard">
      <h2>{user.role === 'admin' ? 'Admin Dashboard' : 'Employee Dashboard'}</h2>
      {user.role === 'admin' && (
        <div className="admin-section">
          <h3>Admin Tools</h3>
          <p>Manage suppliers, inventory, and more.</p>
          
          {/* Last Week Sales Section */}
          <div className="last-week-sales-section">
            <h3>Last Week's Sales</h3>
            {lastWeekSalesLoading && <p>Loading sales...</p>}
            {lastWeekSalesError && <div className="error-message">{lastWeekSalesError}</div>}
            {!lastWeekSalesLoading && !lastWeekSalesError && lastWeekSales.length === 0 && (
              <p>No sales found for the last week</p>
            )}
            {!lastWeekSalesLoading && !lastWeekSalesError && lastWeekSales.length > 0 && (
              <div className="sales-table">
                <table>
                  <thead>
                    <tr>
                      <th>Sale ID</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Employee</th>
                      <th>Total Amount (Rs)</th>
                      <th>Payment Method</th>
                      <th>Payment Status</th>
                      <th>Item Count</th>
                      <th>Total Quantity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lastWeekSales.map((sale, index) => (
                      <tr key={index}>
                        <td>{sale.SaleID}</td>
                        <td>{new Date(sale.SaleDate).toLocaleDateString()}</td>
                        <td>{sale.CustomerName}</td>
                        <td>{sale.EmployeeName}</td>
                        <td>Rs. {sale.TotalAmount.toFixed(2)}</td>
                        <td>{sale.Payment_Method}</td>
                        <td>{sale.Payment_Status}</td>
                        <td>{sale.ItemCount}</td>
                        <td>{sale.TotalQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          {/* Medicine Management Section */}
          <div className="medicine-management-section">
            <h3>Medicine Management</h3>
            <div className="medicine-form-container">
              <h4>{medicineFormMode === 'add' ? 'Add New Medicine' : 'Edit Medicine'}</h4>
              
              {medicineError && <div className="error-message">{medicineError}</div>}
              {medicineSuccess && <div className="success-message">{medicineSuccess}</div>}
              
              <form onSubmit={handleMedicineSubmit} className="medicine-form">
                <div className="form-group">
                  <label htmlFor="medName">Medicine Name</label>
                  <input
                    type="text"
                    id="medName"
                    name="medName"
                    value={medicineFormData.medName}
                    onChange={handleMedicineInputChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="catId">Category</label>
                  <select
                    id="catId"
                    name="catId"
                    value={medicineFormData.catId}
                    onChange={handleMedicineInputChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.Cat_ID} value={category.Cat_ID}>
                        {category.Cat_Name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label htmlFor="medQty">Quantity</label>
                  <input
                    type="number"
                    id="medQty"
                    name="medQty"
                    value={medicineFormData.medQty}
                    onChange={handleMedicineInputChange}
                    min="0"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="medPrice">Price (Rs)</label>
                  <input
                    type="number"
                    id="medPrice"
                    name="medPrice"
                    value={medicineFormData.medPrice}
                    onChange={handleMedicineInputChange}
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="locationRack">Location (Rack)</label>
                  <input
                    type="text"
                    id="locationRack"
                    name="locationRack"
                    value={medicineFormData.locationRack}
                    onChange={handleMedicineInputChange}
                    required
                  />
                </div>
                
           
                
                <div className="form-actions">
                  <button type="submit" className="submit-btn" disabled={medicineLoading}>
                    {medicineLoading ? 'Saving...' : medicineFormMode === 'add' ? 'Add Medicine' : 'Update Medicine'}
                  </button>
                  
                  {medicineFormMode === 'edit' && (
                    <button type="button" className="cancel-btn" onClick={resetMedicineForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
            
            <div className="medicines-list-container">
              <h4>Medicines List</h4>
              
              <div className="search-container">
                <input
                  type="text"
                  placeholder="Search medicines by name or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
              
              {medicineLoading && <p>Loading medicines...</p>}
              
              {!medicineLoading && filteredMedicines.length === 0 && (
                <p>No medicines found</p>
              )}
              
              {!medicineLoading && filteredMedicines.length > 0 && (
                <table className="medicines-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Price (Rs)</th>
                      <th>Location</th>
               
                      <th>                       Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMedicines.map(medicine => (
                      <tr key={medicine.Med_ID}>
                        <td>{medicine.Med_Name}</td>
                        <td>{medicine.Cat_Name}</td>
                        <td>{medicine.Med_Qty}</td>
                        <td>Rs{medicine.Med_Price.toFixed(2)}</td>
                        <td>{medicine.Location_Rack}</td>
                        <td>{medicine.Min_Stock_Level}</td>
                        <td className="action-buttons">
                     
                          <button 
                            className="delete-btn"
                            onClick={() => handleDeleteMedicine(medicine.Med_ID)}
                          >
                       Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          <div className="stock-check-section">
            <h3>Check Stock</h3>
            <div className="stock-filter">
              <input
                type="text"
                name="medicineName"
                placeholder="Search by medicine name..."
                value={stockFilter.medicineName}
                onChange={handleStockFilterChange}
                className="stock-search-input"
              />
              <select
                name="category"
                value={stockFilter.category}
                onChange={handleStockFilterChange}
                className="stock-category-select"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.Cat_ID} value={category.Cat_Name}>
                    {category.Cat_Name}
                  </option>
                ))}
              </select>
            </div>
            {stockLoading && <p>Loading stock...</p>}
            {stockError && <div className="error-message">{stockError}</div>}
            {!stockLoading && !stockError && stockItems.length === 0 && <p>No stock items found</p>}
            {!stockLoading && !stockError && stockItems.length > 0 && (
              <div className="stock-table">
                <table>
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Category</th>
                      <th>Remaining Quantity</th>
                      <th>Location (Rack)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockItems.map((item, index) => (
                      <tr key={index}>
                        <td>{item.MedicineName}</td>
                        <td>{item.Category}</td>
                        <td>{item.RemainingQuantity}</td>
                        <td>{item.Location_Rack}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          <div className="suppliers-section">
            <h3>Suppliers</h3>
            {suppliers.length === 0 ? (
              <p>No suppliers found</p>
            ) : (
              <div className="suppliers-list">
                {suppliers.map(supplier => (
                  <div key={supplier.Sup_ID} className="supplier-card">
                    <h4>{supplier.Sup_name}</h4>
                    <p><strong>Contact:</strong> {supplier.Contact_Person}</p>
                    <p><strong>Phone:</strong> {supplier.Sup_phone}</p>
                    <p><strong>Email:</strong> {supplier.Sup_mail || 'N/A'}</p>
                    <p><strong>Address:</strong> {supplier.Sup_add || 'N/A'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      
      <h3>All Orders</h3>
      <div className="orders-list">
        {orders.map(order => (
          <div key={order.OrderID} className="order-card">
            <h4>Order #{order.OrderID}</h4>
            <p>Customer: {order.Customer_Name}</p>
            <p>Date: {new Date(order.OrderDate).toLocaleDateString()}</p>
            <p>Total: Rs. {order.TotalAmount}</p>
            <p>Payment: {order.Payment_Method} ({order.Payment_Status})</p>
            <p>Delivery Status: {order.Delivery_Status}</p>
            <h5>Items:</h5>
            <ul>
              {order.items.map(item => (
                <li key={item.Med_ID}>
                  {item.Med_Name} - Qty: {item.Quantity} - Total: Rs. {item.Total_Price}
                </li>
              ))}
            </ul>
            <select
              value={order.Delivery_Status}
              onChange={(e) => updateOrderStatus(order.OrderID, e.target.value)}
            >
              <option value="Pending">Pending</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
function OrderHistory({ user }) {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role === 'customer') {
      navigate('/');
      return;
    }
    const fetchOrders = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/sales/all');
        setOrders(response.data);
      } catch (error) {
        console.error('Error fetching orders:', error);
      }
    };
    fetchOrders();
  }, [user, navigate]);

  if (!user || user.role === 'customer') return null;

  return (
    <div className="order-history">
      <h2>Order History</h2>
      {orders.length === 0 ? (
        <p>No orders found</p>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order.OrderID} className="order-card">
              <h4>Order #{order.OrderID}</h4>
              <p>Customer: {order.Customer_Name}</p>
              <p>Date: {new Date(order.OrderDate).toLocaleDateString()}</p>
              <p>Total: Rs. {order.TotalAmount}</p>
              <p>Payment: {order.Payment_Method} ({order.Payment_Status})</p>
              <p>Delivery Status: {order.Delivery_Status}</p>
              <p>Delivery Date: {order.Delivery_Date ? new Date(order.Delivery_Date).toLocaleDateString() : 'N/A'}</p>
              <p>Time Slot: {order.Delivery_Time_Slot || 'N/A'}</p>
              <h5>Items:</h5>
              <ul>
                {order.items.map(item => (
                  <li key={item.Med_ID}>
                    {item.Med_Name} - Qty: {item.Quantity} - Total: Rs. {item.Total_Price}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WellnessAndBeauty({ user }) {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/wellbeing/search');
        setProducts(response.data);
        setFilteredProducts(response.data);
      } catch (error) {
        console.error('Error fetching wellbeing products:', error);
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchFilteredProducts = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/wellbeing/search', {
          params: { name: searchQuery }
        });
        setFilteredProducts(response.data);
      } catch (error) {
        console.error('Error filtering wellbeing products:', error);
      }
    };
    fetchFilteredProducts();
  }, [searchQuery]);

  return (
    <div className="wellness-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>&gt;</span>
        <Link to="/categories">Categories</Link>
        <span>&gt;</span>
        <span>Wellness & Beauty</span>
      </div>
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search wellbeing products by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>
      <div className="wellness-container">
        <div className="wellness-list">
          {filteredProducts.length === 0 ? (
            <p>No products found</p>
          ) : (
            filteredProducts.map(product => (
              <WellnessProductCard key={product.Product_ID} product={product} user={user} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function WellnessProductCard({ product, user }) {
  const [quantity, setQuantity] = useState(1);
  const navigate = useNavigate();

  const addToCart = async () => {
    if (!user || user.role !== 'customer') {
      alert('Please log in as a customer to add items to the cart');
      navigate('/login');
      return;
    }
    try {
      const response = await axios.post('http://localhost:3001/api/cart/add', {
        userID: user.id,
        productID: product.Product_ID,
        quantity
      });
      if (response.data.message === 'Item added to cart') {
        alert('Product added to cart successfully!');
        navigate('/cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to add product to cart');
    }
  };

  return (
    <div className="wellness-product-card">
      <img
        src={product.Image_URL || 'https://via.placeholder.com/150?text=Product'}
        alt={product.Product_Name}
        className="product-image"
      />
      <h4>{product.Product_Name}</h4>
      <div className="price-section">
        <span className="price">Rs. {product.Product_Price}</span>
      </div>
      <div className="product-details">
        <p><strong>Type:</strong> {product.Product_Type || 'N/A'}</p>
        <p><strong>Description:</strong> {product.Description || 'N/A'}</p>
        <p><strong>Usage:</strong> {product.Usage_Instructions || 'N/A'}</p>
        <p><strong>Warranty:</strong> {product.Warranty_Period || 'N/A'}</p>
      </div>
      <div className="quantity-control">
        <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
        <span>{quantity}</span>
        <button onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>
      <button className="add-to-cart" onClick={addToCart}>Add To Cart</button>
    </div>
  );
}

function DevicesAndInjectables({ user }) {
  const [devices, setDevices] = useState([]);
  const [filteredDevices, setFilteredDevices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/devices/search');
        setDevices(response.data);
        setFilteredDevices(response.data);
      } catch (error) {
        console.error('Error fetching devices:', error);
      }
    };
    fetchDevices();
  }, []);

  useEffect(() => {
    const fetchFilteredDevices = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/devices/search', {
          params: { name: searchQuery }
        });
        setFilteredDevices(response.data);
      } catch (error) {
        console.error('Error filtering devices:', error);
      }
    };
    fetchFilteredDevices();
  }, [searchQuery]);

  return (
    <div className="devices-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>&gt;</span>
        <Link to="/categories">Categories</Link>
     <span>&gt;</span>
        <span>Devices & Injectables</span>
      </div>
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search devices by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>
      <div className="devices-container">
        <div className="devices-list">
          {filteredDevices.length === 0 ? (
            <p>No devices found</p>
          ) : (
            filteredDevices.map(device => (
              <DeviceCard key={device.Device_ID} device={device} user={user} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function DeviceCard({ device, user }) {
  const [quantity, setQuantity] = useState(1);
  const navigate = useNavigate();

  const addToCart = async () => {
    if (!user || user.role !== 'customer') {
      alert('Please log in as a customer to add items to the cart');
      navigate('/login');
      return;
    }
    try {
      const response = await axios.post('http://localhost:3001/api/cart/add', {
        userID: user.id,
        deviceID: device.Device_ID,
        quantity
      });
      if (response.data.message === 'Item added to cart') {
        alert('Device added to cart successfully!');
        navigate('/cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error.response?.data || error);
      alert(error.response?.data?.error || 'Failed to add device to cart');
    }
  };

  return (
    <div className="device-card">
      <img
        src={device.Image_URL || 'https://via.placeholder.com/150?text=Device'}
        alt={device.Device_Name}
        className="device-image"
      />
      <h4>{device.Device_Name}</h4>
      <div className="price-section">
        <span className="price">Rs. {device.Device_Price}</span>
      </div>
      <div className="device-details">
        <p><strong>Type:</strong> {device.Device_Type || 'N/A'}</p>
        <p><strong>Description:</strong> {device.Description || 'N/A'}</p>
        <p><strong>Warranty:</strong> {device.Warranty_Period || 'N/A'}</p>
      </div>
      <div className="quantity-control">
        <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
        <span>{quantity}</span>
        <button onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>
      <button className="add-to-cart" onClick={addToCart}>Add To Cart</button>
    </div>
  );
}


function MedicineManagement({ user }) {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formMode, setFormMode] = useState('add');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    medId: '',
    medName: '',
    medQty: '',
    catId: '',
    medPrice: '',
    locationRack: '',
    minStockLevel: ''
  });

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchMedicines();
      fetchCategories();
    }
  }, [user]);

  const fetchMedicines = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('http://localhost:3001/api/medicines', {
        headers: { user: JSON.stringify(user) }
      });
      setMedicines(response.data);
    } catch (error) {
      console.error('Error fetching medicines:', error.response?.data || error);
      setError(error.response?.data?.error || 'Failed to fetch medicines');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get('http://localhost:3001/api/categories', {
        headers: { user: JSON.stringify(user) }
      });
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error.response?.data || error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const resetForm = () => {
    setFormData({
      medId: '',
      medName: '',
      medQty: '',
      catId: '',
      medPrice: '',
      locationRack: '',
      minStockLevel: ''
    });
    setFormMode('add');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage('');

    const medicineData = {
      medName: formData.medName,
      medQty: parseInt(formData.medQty),
      catId: parseInt(formData.catId),
      medPrice: parseFloat(formData.medPrice),
      locationRack: formData.locationRack,
      minStockLevel: parseInt(formData.minStockLevel)
    };

    try {
      if (formMode === 'add') {
        await axios.post('http://localhost:3001/api/medicines', medicineData, {
          headers: { user: JSON.stringify(user) }
        });
        setSuccessMessage('Medicine added successfully');
      } else if (formMode === 'edit') {
        await axios.put(`http://localhost:3001/api/medicines/${formData.medId}`, medicineData, {
          headers: { user: JSON.stringify(user) }
        });
        setSuccessMessage('Medicine updated successfully');
      }
      
      fetchMedicines();
      resetForm();
    } catch (error) {
      console.error('Error saving medicine:', error.response?.data || error);
      setError(error.response?.data?.error || 'Failed to save medicine');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (medicine) => {
    setFormData({
      medId: medicine.Med_ID,
      medName: medicine.Med_Name,
      medQty: medicine.Med_Qty.toString(),
      catId: medicine.Cat_ID.toString(),
      medPrice: medicine.Med_Price.toString(),
      locationRack: medicine.Location_Rack,
      minStockLevel: medicine.Min_Stock_Level.toString()
    });
    setFormMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (medId) => {
    if (!window.confirm('Are you sure you want to delete this medicine?')) {
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMessage('');

    try {
      await axios.delete(`http://localhost:3001/api/medicines/${medId}`, {
        headers: { user: JSON.stringify(user) }
      });
      setSuccessMessage('Medicine removed successfully');
      fetchMedicines();
    } catch (error) {
      console.error('Error deleting medicine:', error.response?.data || error);
      setError(error.response?.data?.error || 'Failed to delete medicine');
    } finally {
      setLoading(false);
    }
  };

  const filteredMedicines = medicines.filter(medicine => 
    medicine.Med_Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.Cat_Name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user || user.role !== 'admin') {
    return <div className="access-denied">Admin access required</div>;
  }

  return (
    <div className="medicine-management">
      <h2>Medicine Management</h2>
      
      <div className="medicine-form-container">
        <h3>{formMode === 'add' ? 'Add New Medicine' : 'Edit Medicine'}</h3>
        
        {error && <div className="error-message">{error}</div>}
        {successMessage && <div className="success-message">{successMessage}</div>}
        
        <form onSubmit={handleSubmit} className="medicine-form">
          <div className="form-group">
            <label htmlFor="medName">Medicine Name</label>
            <input
              type="text"
              id="medName"
              name="medName"
              value={formData.medName}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="catId">Category</label>
            <select
              id="catId"
              name="catId"
              value={formData.catId}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category.Cat_ID} value={category.Cat_ID}>
                  {category.Cat_Name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="medQty">Quantity</label>
            <input
              type="number"
              id="medQty"
              name="medQty"
              value={formData.medQty}
              onChange={handleInputChange}
              min="0"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="medPrice">Price (RS)</label>
            <input
              type="number"
              id="medPrice"
              name="medPrice"
              value={formData.medPrice}
              onChange={handleInputChange}
              min="0"
              step="0.01"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="locationRack">Location (Rack)</label>
            <input
              type="text"
              id="locationRack"
              name="locationRack"
              value={formData.locationRack}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="minStockLevel">Minimum Stock Level</label>
            <input
              type="number"
              id="minStockLevel"
              name="minStockLevel"
              value={formData.minStockLevel}
              onChange={handleInputChange}
              min="0"
              required
            />
          </div>
          
          <div className="form-actions">
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Saving...' : formMode === 'add' ? 'Add Medicine' : 'Update Medicine'}
            </button>
            
            {formMode === 'edit' && (
              <button type="button" className="cancel-btn" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
      
      <div className="medicines-list-container">
        <h3>Medicines List</h3>
        
        <div className="search-container">
          <input
            type="text"
            placeholder="Search medicines by name or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        {loading && <p>Loading medicines...</p>}
        
        {!loading && filteredMedicines.length === 0 && (
          <p>No medicines found</p>
        )}
        
        {!loading && filteredMedicines.length > 0 && (
          <table className="medicines-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Price (Rs)</th>
                <th>Location</th>
                <th>Min Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedicines.map(medicine => (
                <tr key={medicine.Med_ID}>
                  <td>{medicine.Med_Name}</td>
                  <td>{medicine.Cat_Name}</td>
                  <td>{medicine.Med_Qty}</td>
                  <td>Rs{medicine.Med_Price.toFixed(2)}</td>
                  <td>{medicine.Location_Rack}</td>
                  <td>{medicine.Min_Stock_Level}</td>
                  <td className="action-buttons">
           
                    <button 
                      className="delete-btn"
                      onClick={() => handleDelete(medicine.Med_ID)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}


function CustomerOrderHistory({ user }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    if (!user) return;
    console.log('User object:', user); // Debug: Log the user object
  console.log('User ID:', user.id);  // Debug: Log the user.id
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`http://localhost:3001/api/users/${user.id}/orders`);
        setOrders(response.data);
        setError(null);
      } catch (err) {
        console.error('Error fetching order history:', err);
        setError('Failed to load order history. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  const toggleOrderDetails = (orderId) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
    } else {
      setExpandedOrder(orderId);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Delivered':
        return 'status-delivered';
      case 'Processing':
        return 'status-processing';
      case 'Shipped':
        return 'status-shipped';
      case 'Cancelled':
        return 'status-cancelled';
      case 'Pending':
        return 'status-pending';
      default:
        return '';
    }
  };

  if (!user) {
    return (
      <div className="order-history-container">
        <div className="login-prompt">
          <h3>Please log in to view your order history</h3>
          <Link to="/login" className="login-button">Log In</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="order-history-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading your order history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-history-container">
        <div className="error-message">
          <h3>Oops! Something went wrong</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="order-history-container">
      <h2>Your Order History</h2>
      
      {orders.length === 0 ? (
        <div className="no-orders">
          <p>You haven't placed any orders yet.</p>
          <Link to="/products" className="shop-now-button">Shop Now</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.OrderID} className="order-card">
              <div className="order-header" onClick={() => toggleOrderDetails(order.OrderID)}>
                <div className="order-basic-info">
                  <div className="order-id">
                    <span>Order #:</span> {order.OrderID}
                  </div>
                  <div className="order-date">
                    <span>Placed on:</span> {order.OrderDate}
                  </div>
                </div>
                
                <div className="order-summary">
                  <div className="order-amount">
                    <span>Total:</span> Rs. {order.TotalAmount.toFixed(2)}
                  </div>
                  <div className="order-item-count">
                    <span>Items:</span> {order.TotalQuantity}
                  </div>
                </div>
                
                <div className="order-status-section">
                  <div className={`order-status ${getStatusClass(order.Delivery_Status)}`}>
                    {order.Delivery_Status || 'Processing'}
                  </div>
                  <div className="order-expand-icon">
                    {expandedOrder === order.OrderID ? '▲' : '▼'}
                  </div>
                </div>
              </div>
              
              {expandedOrder === order.OrderID && (
                <div className="order-details">
                  <div className="order-payment-info">
                    <div>
                      <span>Payment Method:</span> {order.Payment_Method}
                    </div>
                    <div>
                      <span>Payment Status:</span> {order.Payment_Status}
                    </div>
                  </div>
                  
                  {order.Delivery_Date && (
                    <div className="order-delivery-info">
                      <div>
                        <span>Delivery Date:</span> {new Date(order.Delivery_Date).toLocaleDateString()}
                      </div>
                      {order.Delivery_Time_Slot && (
                        <div>
                          <span>Time Slot:</span> {order.Delivery_Time_Slot}
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="order-items">
                    <h4>Items in this order</h4>
                    <div className="items-list">
                      {order.Items.map((item) => (
                        <OrderItem key={item.Sale_Item_ID} item={item} />
                      ))}
                    </div>
                  </div>
                  
                  <Link to={`/orders/${order.OrderID}`} className="view-full-order-button">
                    View Full Order Details
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OrderItem({ item }) {
  // Default image if none available
  const defaultImage = 'https://via.placeholder.com/80?text=No+Image';
  
  return (
    <div className="order-item">
      <div className="item-image">
        <img 
          src={item.Image_URL || defaultImage} 
          alt={item.Med_Name} 
          onError={(e) => { e.target.src = defaultImage; }}
        />
      </div>
      
      <div className="item-details">
        <div className="item-name">{item.Med_Name}</div>
        <div className="item-type">{item.ItemType}</div>
        <div className="item-meta">
          <span className="item-quantity">Qty: {item.Quantity}</span>
          <span className="item-price">Rs. {item.Unit_Price.toFixed(2)}</span>
        </div>
      </div>
      
      <div className="item-total">
        Rs. {item.TotalPrice.toFixed(2)}
      </div>
    </div>
  );
}

function OrderDetails({ user }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;
    
    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`http://localhost:3001/api/orders/${orderId}`);
        setOrder(response.data);
        setError(null);
      } catch (err) {
        console.error('Error fetching order details:', err);
        if (err.response && err.response.status === 404) {
          setError('Order not found. It may have been removed or you might not have access to it.');
        } else {
          setError('Failed to load order details. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [user, orderId]);

  const getStatusClass = (status) => {
    switch (status) {
      case 'Delivered':
        return 'status-delivered';
      case 'Processing':
        return 'status-processing';
      case 'Shipped':
        return 'status-shipped';
      case 'Cancelled':
        return 'status-cancelled';
      case 'Pending':
        return 'status-pending';
      default:
        return '';
    }
  };

  if (!user) {
    return (
      <div className="order-details-container">
        <div className="login-prompt">
          <h3>Please log in to view order details</h3>
          <Link to="/login" className="login-button">Log In</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="order-details-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-details-container">
        <div className="error-message">
          <h3>Oops! Something went wrong</h3>
          <p>{error}</p>
          <div className="error-actions">
            <button onClick={() => window.location.reload()} className="retry-button">
              Try Again
            </button>
            <Link to="/orders" className="back-button">
              Back to Order History
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="order-details-container">
      <div className="order-details-header">
        <button className="back-link" onClick={() => navigate(-1)}>
          ← Back to Order History
        </button>
        <h2>Order #{orderId} Details</h2>
      </div>
      
      <div className="order-details-card">
        <div className="order-meta-info">
          <div className="order-date-status">
            <div className="order-meta-item">
              <span className="label">Order Date:</span>
              <span>{order.OrderDate}</span>
            </div>
            <div className="order-meta-item">
              <span className="label">Status:</span>
              <span className={`status-badge ${getStatusClass(order.Delivery_Status)}`}>
                {order.Delivery_Status || 'Processing'}
              </span>
            </div>
          </div>
          
          <div className="order-payment-delivery">
            <div className="order-meta-item">
              <span className="label">Payment Method:</span>
              <span>{order.Payment_Method}</span>
            </div>
            <div className="order-meta-item">
              <span className="label">Payment Status:</span>
              <span>{order.Payment_Status}</span>
            </div>
          </div>
          
          {order.Delivery_Date && (
            <div className="order-delivery-details">
              <div className="order-meta-item">
                <span className="label">Delivery Date:</span>
                <span>{new Date(order.Delivery_Date).toLocaleDateString()}</span>
              </div>
              {order.Delivery_Time_Slot && (
                <div className="order-meta-item">
                  <span className="label">Time Slot:</span>
                  <span>{order.Delivery_Time_Slot}</span>
                </div>
              )}
            </div>
          )}
          
          {order.DeliveryAddress && (
            <div className="order-address">
              <div className="order-meta-item full-width">
                <span className="label">Delivery Address:</span>
                <span>{order.DeliveryAddress}</span>
              </div>
            </div>
          )}
        </div>
        
        <div className="order-items-section">
          <h3>Items in Your Order</h3>
          <div className="order-items-list">
            {order.Items.map((item) => (
              <OrderItem key={item.Sale_Item_ID} item={item} />
            ))}
          </div>
          
          <div className="order-summary-totals">
            <div className="summary-row">
              <span>Subtotal ({order.TotalQuantity} items):</span>
              <span>Rs. {(order.TotalAmount - 0).toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee:</span>
              <span>Rs. 0.00</span>
            </div>
            <div className="summary-row total">
              <span>Total:</span>
              <span>Rs. {order.TotalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        <div className="order-actions">
          <Link to="/help" className="help-button">
            Need Help?
          </Link>
        </div>
      </div>
    </div>
  );
}
export default App;