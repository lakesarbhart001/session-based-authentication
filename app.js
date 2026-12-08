require('dotenv').config()
const express = require('express')
const path = require('path')
const bcrypt = require('bcrypt')
const session = require('express-session')
const MongoStore = require('connect-mongo').default
const app = express()

const database = require('./config/db')
const User = require('./models/user')

//middlewares

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    name: 'connect.sid',
    secret: process.env.SECRET_SESSION,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URL,
        collectionName: 'sessions',
        ttl: 14 * 24 * 60 * 60
    }),
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 14 * 24 * 60 * 60 * 1000

    }
}))

app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');

//==========================Get Requests==========================//

app.get('/', (req, res) => {
    res.render('login')
})

app.get('/register', (req, res) => {
    res.render('register')
})

app.get('/login', (req, res) => {
    res.render('login')
})


app.get('/profile', async (req, res) => {

    try {
        if (!req.session.userId) {
            return res.redirect('/login')
        }
        //fetch login user
        const user = await User.findById(req.session.userId).select('-password')

        //checking that user exist or not
        if (!user) {
            return req.session.destroy((err) => {
                if (err) {
                    return res.status(500).send('somthing went wrong')
                }
                res.clearCookie('connect.sid')
                return res.redirect('/login')
            })
        }
        res.render('profile', { user })


    } catch (error) {
        console.error(error);
        return res.status(500).send('somthing went wrong')

    }

})

//==========================Post Requests==========================//

app.post('/register', async (req, res) => {

    try {
        const {
            fullName,
            username,
            email,
            password,
            phone,
            dateOfBirth,
            gender,
            bio
        } = req.body

        // Normalize email and username
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim().toLowerCase();

        //user's existance
        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { username: normalizedUsername }
            ]
        })
        if (existingUser) {
            if (existingUser.email === normalizedEmail) {
                return res.status(409).render('register', {
                    error: 'This email is already registered!'
                });
            }

            if (existingUser.username === normalizedUsername) {
                return res.status(409).render('register', {
                    error: 'This username is already taken!'
                });
            }

        }

        // hashed password
        const hashedPassword = await bcrypt.hash(password, 12)

        //create user
        const newUser = new User({
            fullName,
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            phone,
            dateOfBirth,
            gender,
            bio
        })
        await newUser.save()
        req.session.regenerate((err) => {

            if (err) {
                res.status(500).send('Somthing went Wrong')
            }
            //store registired user's id
            req.session.userId = newUser._id

            //save session
            req.session.save((err) => {
                if (err) {
                    res.status(500).send('Somthing went Wrong')
                }
                return res.redirect('/profile')
            })
        })




    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).render('register', {
                error: 'Email or username already exists!'
            });
        }


        return res.status(500).render('register', {
            error: 'Something went wrong. Please try again!'
        });
    }

})

//============================ LOGIN ROUTE ===================================//

app.post('/login', async (req, res) => {
    try {
        const {
            usernameOrEmail,
            password
        } = req.body

        if (!usernameOrEmail?.trim() || !password) {
            return res.status(400).send('All fields are required')
        }
        const loginIdentifier = usernameOrEmail.trim().toLowerCase()

        const existingUser = await User.findOne({
            $or: [
                { email: loginIdentifier },
                { username: loginIdentifier }
            ]
        })


        if (existingUser) {
            const rightPassword = await bcrypt.compare(password, existingUser.password)
            if (rightPassword) {
                //profile
                req.session.regenerate((err) => {
                    if (err) {
                        return res.status(500).send('somthing Went Wrong !')
                    }
                    req.session.userId = existingUser._id

                    req.session.save((err) => {
                        if (err) {
                            return res.status(500).send('somthing went wrong !')
                        }
                        return res.redirect('/profile')
                    })
                })

            }
            else {
                return res.send("Invalid username/email or password")
            }

        }
        else {
            return res.send(`Invalid username/email or password`)

        }
    } catch (error) {
        console.error(error);
        res.status(500).send('Somthing went Wrong')
    }
})

//==========================LogOut==========================

app.post('/logout', (req, res, next) => {
    req.session.destroy((err) => {
        if (err) {
            return next(err)
        }
        res.clearCookie('connect.sid')
        return res.redirect('/login')
    })
})



const startServer = async () => {
    try {
        await database()
        app.listen(process.env.PORT, () => {
            console.log('Sab Theek !')
        })
    } catch (error) {
        console.error(error);
        process.exit(1)
    }
}

startServer()