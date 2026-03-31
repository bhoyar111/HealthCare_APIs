import { jest } from '@jest/globals';
import controller from '../controller/controller.js';
import Questions from '../models/questions.js';
import { sendError, sendSuccess } from '../utils/customeResponse.js';

jest.mock('../models/questions.js');
jest.mock('../utils/customeResponse.js');

describe('addQuestions', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {
        questionFor: 'testType',
        question: 'testQuestion',
        type: 'multiple-choice',
        options: ['option1', 'option2'],
        orderNo: 1,
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  test('test_add_new_question_success', async () => {
    Questions.findOne.mockResolvedValue(null);
    Questions.prototype.save.mockResolvedValue({ id: '123', ...req.body });

    await controller.addQuestions(req, res);

    expect(Questions.findOne).toHaveBeenCalledWith({
      questionFor: 'testType',
      orderNo: 1,
      isDeleted: false,
      isActivated: true,
    });
    expect(Questions.prototype.save).toHaveBeenCalled();
    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Questions question added successfully',
      { id: '123', ...req.body }
    );
  });

  test('test_success_message_on_add', async () => {
    Questions.findOne.mockResolvedValue(null);
    Questions.prototype.save.mockResolvedValue({ id: '123', ...req.body });

    await controller.addQuestions(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Questions question added successfully',
      { id: '123', ...req.body }
    );
  });

  test('test_question_data_saved_correctly', async () => {
    Questions.findOne.mockResolvedValue(null);
    const savedData = { id: '123', ...req.body };
    Questions.prototype.save.mockResolvedValue(savedData);

    await controller.addQuestions(req, res);

    expect(Questions.prototype.save).toHaveBeenCalled();
    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Questions question added successfully',
      savedData
    );
  });

  test('test_duplicate_question_error', async () => {
    Questions.findOne.mockResolvedValue({ id: '123', ...req.body });

    await controller.addQuestions(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      200,
      `A question with type 'testType' and orderNo '1' already exists. Please use a different type or order number.`
    );
  });

  test('test_database_save_failure_handling', async () => {
    Questions.findOne.mockResolvedValue(null);
    Questions.prototype.save.mockRejectedValue(new Error('Save failed'));

    await controller.addQuestions(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      500,
      'Failed to add Questions questions',
      'Save failed'
    );
  });

  test('test_unexpected_error_handling', async () => {
    Questions.findOne.mockRejectedValue(new Error('Unexpected error'));

    await controller.addQuestions(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      500,
      'Failed to add Questions questions',
      'Unexpected error'
    );
  });
});