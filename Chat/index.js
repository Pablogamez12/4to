require('dotenv').config()
console.log('JWT_SECRET:', process.env.JWT_SECRET)
const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const mongoose = require('mongoose')
const authRoutes = require('./routes/auth')
const { verifyToken } = require('./middleware/auth')

const app = express()
const server = http.createServer(app)
const io = new Server(server)

app.use(express.json())
app.use(express.static('public'))
app.use('/api', authRoutes)

const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#e91e63']
let colorIndex = 0

io.use((socket, next) => {
  const token = socket.handshake.auth.token
  const payload = verifyToken(token)

  if (!payload) {
    return next(new Error('Token inválido'))
  }

  socket.username = payload.username
  socket.color = COLORS[colorIndex % COLORS.length]
  colorIndex++

  next()
})

io.on('connection', (socket) => {
  console.log(`${socket.username} conectado`)

  io.emit('user-joined', { username: socket.username, color: socket.color })

  socket.on('message', (text) => {
    const safeText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

    io.emit('message', {
      username: socket.username,
      color: socket.color,
      text: safeText
    })
  })

  socket.on('disconnect', () => {
    console.log(`${socket.username} desconectado`)
    io.emit('user-left', { username: socket.username })
  })
})

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB conectado'))
  .catch(err => console.error('Error MongoDB:', err))

const PORT = process.env.PORT || 3000
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor en puerto ${PORT}`)
})