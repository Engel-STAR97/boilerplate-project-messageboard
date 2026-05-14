const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {
  let threadId;
  let replyId;

  test('Creating a new thread: POST request to /api/threads/{board}', function (done) {
    chai
      .request(server)
      .post('/api/threads/general')
      .send({
        text: 'Test thread',
        delete_password: 'password123'
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        assert.property(res.body, 'text');
        assert.property(res.body, 'created_on');
        assert.property(res.body, 'bumped_on');
        assert.property(res.body, 'reported');
        assert.property(res.body, 'delete_password');
        assert.property(res.body, 'replies');

        threadId = res.body._id;
        done();
      });
  });

  test('Creating a new reply: POST request to /api/replies/{board}', function (done) {
    chai
      .request(server)
      .post('/api/replies/general')
      .send({
        thread_id: threadId,
        text: 'Test reply',
        delete_password: 'replypass'
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        assert.property(res.body, 'replies');
        assert.isAtLeast(res.body.replies.length, 1);

        replyId = res.body.replies[0]._id;
        done();
      });
  });

  test('Viewing the 10 most recent threads with 3 replies each: GET request to /api/threads/{board}', function (done) {
    chai
      .request(server)
      .get('/api/threads/general')
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtMost(res.body.length, 10);

        if (res.body.length > 0) {
          assert.notProperty(res.body[0], 'delete_password');
          assert.notProperty(res.body[0], 'reported');
          assert.isAtMost(res.body[0].replies.length, 3);
        }

        done();
      });
  });

  test('Viewing a single thread with all replies: GET request to /api/replies/{board}', function (done) {
    chai
      .request(server)
      .get('/api/replies/general')
      .query({ thread_id: threadId })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        assert.property(res.body, 'replies');
        assert.isArray(res.body.replies);

        assert.notProperty(res.body, 'delete_password');
        assert.notProperty(res.body, 'reported');

        done();
      });
  });

  test('Deleting a thread with the incorrect password: DELETE request to /api/threads/{board}', function (done) {
    chai
      .request(server)
      .delete('/api/threads/general')
      .send({
        thread_id: threadId,
        delete_password: 'wrongpassword'
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Deleting a thread with the correct password: DELETE request to /api/threads/{board}', function (done) {
    chai
      .request(server)
      .post('/api/threads/general')
      .send({
        text: 'Thread to delete',
        delete_password: 'deletepass'
      })
      .end(function (err, res) {
        const idToDelete = res.body._id;

        chai
          .request(server)
          .delete('/api/threads/general')
          .send({
            thread_id: idToDelete,
            delete_password: 'deletepass'
          })
          .end(function (err, res) {
            assert.equal(res.status, 200);
            assert.equal(res.text, 'success');
            done();
          });
      });
  });

  test('Reporting a thread: PUT request to /api/threads/{board}', function (done) {
    chai
      .request(server)
      .put('/api/threads/general')
      .send({
        thread_id: threadId
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });

  test('Deleting a reply with the incorrect password: DELETE request to /api/replies/{board}', function (done) {
    chai
      .request(server)
      .delete('/api/replies/general')
      .send({
        thread_id: threadId,
        reply_id: replyId,
        delete_password: 'wrongpassword'
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Deleting a reply with the correct password: DELETE request to /api/replies/{board}', function (done) {
    chai
      .request(server)
      .delete('/api/replies/general')
      .send({
        thread_id: threadId,
        reply_id: replyId,
        delete_password: 'replypass'
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'success');
        done();
      });
  });

  test('Reporting a reply: PUT request to /api/replies/{board}', function (done) {
    chai
      .request(server)
      .put('/api/replies/general')
      .send({
        thread_id: threadId,
        reply_id: replyId
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });
});