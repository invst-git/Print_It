// Import necessary libraries and modules
const request = require('supertest');
const { expect } = require('chai');
const app = require('../index'); // Your Express app
const pool = require('../config/db'); // Your database connection pool

// Start a test suite for the User API endpoints
describe('POST /api/users/register', () => {

  // This 'beforeEach' hook runs before each 'it' block in this suite.
  // It cleans the Users table to ensure each test starts with a fresh database.
  beforeEach(async () => {
    await pool.query('DELETE FROM Users');
  });
  
  it('should register a new user successfully', async () => {
    // Define the new user's data
    const newUser = {
      email: 'test@example.com',
      password: 'password123',
    };

    // Use Supertest to send a POST request to the registration endpoint
    const res = await request(app)
      .post('/api/users/register')
      .send(newUser); // Send the newUser object as the request body

    // Assertions to verify the response
    expect(res.status).to.equal(201); // Expect a '201 Created' status code
    expect(res.body).to.be.an('object'); // Expect the body to be an object
    expect(res.body.message).to.equal('User registered successfully!');
    expect(res.body.user.email).to.equal(newUser.email);
  });

  it('should fail to register a user with an already existing email', async () => {
    // First, create a user to ensure one exists in the database
    const existingUser = {
      email: 'existing@example.com',
      password: 'password123',
    };
    await request(app).post('/api/users/register').send(existingUser);
    
    // Now, attempt to register the same user again
    const res = await request(app)
      .post('/api/users/register')
      .send(existingUser);

    // Assertions for the failed registration
    expect(res.status).to.equal(400); // Expect a '400 Bad Request' status
    expect(res.body.message).to.equal('User with this email already exists.');
  });
});

// Start a new test suite for the Login endpoint
describe('POST /api/users/login', () => {

  // This hook runs once before all tests in this suite.
  // We register a user here so we have a valid user to test logging in with.
  before(async () => {
    // Clean the table first to be safe
    await pool.query('DELETE FROM Users');
    
    const user = {
      email: 'loginuser@example.com',
      password: 'password123',
    };
    await request(app).post('/api/users/register').send(user);
  });

  it('should log in a registered user and return a JWT', async () => {
    const credentials = {
      email: 'loginuser@example.com',
      password: 'password123',
    };

    // Send a request to the login endpoint
    const res = await request(app)
      .post('/api/users/login')
      .send(credentials);

    // Assertions for a successful login
    expect(res.status).to.equal(200);
    expect(res.body.message).to.equal('Login successful!');
    expect(res.body).to.have.property('token'); // Check that a token property exists
    expect(res.body.token).to.be.a('string'); // Check that the token is a string
    expect(res.body.token).to.not.be.empty; // Check that the token is not empty
  });

  it('should fail to log in with an incorrect password', async () => {
    const credentials = {
      email: 'loginuser@example.com',
      password: 'wrongpassword',
    };

    // Send a request with invalid credentials
    const res = await request(app)
      .post('/api/users/login')
      .send(credentials);

    // Assertions for a failed login
    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal('Invalid credentials.');
  });
});
