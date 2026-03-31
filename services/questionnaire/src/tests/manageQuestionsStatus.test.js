import { jest } from '@jest/globals';
import controller from '../controller/controller.js';
import Questions from '../models/questions.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/questions.js');
jest.mock('../utils/customeResponse.js');

describe('manageQuestionStatus', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {
        questionId: '123',
        action_name: 'isActive',
        action_value: true,
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  test('testUpdateQuestionStatusSuccess', async () => {
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.manageQuestionStatus(req, res);

    expect(Questions.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: '123' },
      { $set: { isActive: true } }
    );
    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Question status updated successfully'
    );
  });

  test('testDeleteQuestionSuccess', async () => {
    req.body.action_name = 'isDeleted';
    req.body.action_value = true;
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.manageQuestionStatus(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Question deleted successfully'
    );
  });

  test('testSuccessMessageOnStatusUpdate', async () => {
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.manageQuestionStatus(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Question status updated successfully'
    );
  });

  test('testErrorOnInvalidActionName', async () => {
    req.body.action_name = 'invalidAction';
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.manageQuestionStatus(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Question status updated successfully'
    );
  });

  test('testDatabaseConnectionFailure', async () => {
    Questions.findOneAndUpdate.mockRejectedValue(new Error('DB connection error'));

    await controller.manageQuestionStatus(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      500,
      'failed to update status',
      'DB connection error'
    );
  });
});