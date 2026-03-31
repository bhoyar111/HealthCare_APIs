import { jest } from '@jest/globals';
import controller from '../controller/controller.js';
import Questions from '../models/questions.js';
import { sendError, sendSuccess } from '../utils/customeResponse.js';

jest.mock('../models/questions.js');
jest.mock('../utils/customeResponse.js');

describe('updateQuestions', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {
        questionId: '123',
        questionFor: 'test',
        question: 'What is your name?',
        type: 'text',
        options: [],
        orderNo: 1,
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  test('test_successful_question_update', async () => {
    Questions.findOne.mockResolvedValue(null);
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.updateQuestions(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Question updated successfully');
  });

  test('test_update_question_options', async () => {
    req.body.options = ['Option 1', 'Option 2'];
    Questions.findOne.mockResolvedValue(null);
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.updateQuestions(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Question updated successfully');
  });

  test('test_update_question_order_no', async () => {
    req.body.orderNo = 2;
    Questions.findOne.mockResolvedValue(null);
    Questions.findOneAndUpdate.mockResolvedValue(true);

    await controller.updateQuestions(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Question updated successfully');
  });

  test('test_duplicate_order_no_prevention', async () => {
    Questions.findOne.mockResolvedValue(true);

    await controller.updateQuestions(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      200,
      'Another question with order no 1 already exists for test. Please change order for this question.'
    );
  });

  test('test_database_operation_failure', async () => {
    Questions.findOne.mockRejectedValue(new Error('Database error'));

    await controller.updateQuestions(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, 'Failed to update question', expect.any(Error));
  });

});