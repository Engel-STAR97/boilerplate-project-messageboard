"use strict";

const boards = {};

function makeId() {
  return Date.now().toString() + Math.random().toString(36).slice(2);
}

module.exports = function (app) {
  app
    .route("/api/threads/:board")
    .post(function (req, res) {
      const board = req.params.board;
      const { text, delete_password } = req.body;

      if (!boards[board]) boards[board] = [];

      const now = new Date();

      const thread = {
        _id: makeId(),
        text,
        created_on: now,
        bumped_on: now,
        reported: false,
        delete_password,
        replies: [],
      };

      boards[board].unshift(thread);
      res.json(thread);
    })

    .get(function (req, res) {
      const board = req.params.board;

      const threads = (boards[board] || [])
        .sort((a, b) => new Date(b.bumped_on) - new Date(a.bumped_on))
        .slice(0, 10)
        .map((thread) => ({
          _id: thread._id,
          text: thread.text,
          created_on: thread.created_on,
          bumped_on: thread.bumped_on,
          replies: thread.replies
            .slice()
            .sort((a, b) => new Date(b.created_on) - new Date(a.created_on))
            .slice(0, 3)
            .map((reply) => ({
              _id: reply._id,
              text: reply.text,
              created_on: reply.created_on,
            })),
        }));

      res.json(threads);
    })

    .delete(function (req, res) {
      const board = req.params.board;
      const { thread_id, delete_password } = req.body;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (!thread || thread.delete_password !== delete_password) {
        return res.send("incorrect password");
      }

      boards[board] = boards[board].filter((t) => t._id !== thread_id);
      res.send("success");
    })

    .put(function (req, res) {
      const board = req.params.board;
      const { thread_id } = req.body;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (thread) thread.reported = true;

      res.send("reported");
    });

  app
    .route("/api/replies/:board")
    .post(function (req, res) {
      const board = req.params.board;
      const { thread_id, text, delete_password } = req.body;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (!thread) return res.json({ error: "thread not found" });

      const now = new Date();

      const reply = {
        _id: makeId(),
        text,
        created_on: now,
        delete_password,
        reported: false,
      };

      thread.replies.push(reply);
      thread.bumped_on = now;

      res.json(thread);
    })

    .get(function (req, res) {
      const board = req.params.board;
      const { thread_id } = req.query;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (!thread) return res.json({ error: "thread not found" });

      res.json({
        _id: thread._id,
        text: thread.text,
        created_on: thread.created_on,
        bumped_on: thread.bumped_on,
        replies: thread.replies.map((reply) => ({
          _id: reply._id,
          text: reply.text,
          created_on: reply.created_on,
        })),
      });
    })

    .delete(function (req, res) {
      const board = req.params.board;
      const { thread_id, reply_id, delete_password } = req.body;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (!thread) return res.send("incorrect password");

      const reply = thread.replies.find((r) => r._id === reply_id);

      if (!reply || reply.delete_password !== delete_password) {
        return res.send("incorrect password");
      }

      reply.text = "[deleted]";
      res.send("success");
    })

    .put(function (req, res) {
      const board = req.params.board;
      const { thread_id, reply_id } = req.body;

      const thread = (boards[board] || []).find((t) => t._id === thread_id);

      if (thread) {
        const reply = thread.replies.find((r) => r._id === reply_id);
        if (reply) reply.reported = true;
      }

      res.send("reported");
    });
};
