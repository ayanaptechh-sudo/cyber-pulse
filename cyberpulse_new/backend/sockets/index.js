module.exports = function initSockets(io) {
  io.on('connection', (socket) => {
    socket.emit('hello', { msg: 'Connected to CyberPulse live feed' });
    socket.on('disconnect', () => {});
  });
};
