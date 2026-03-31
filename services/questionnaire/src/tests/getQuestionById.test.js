import Questions from '../models/questions';
import { sendSuccess, sendError } from '../utils/customeResponse';
import controller from '../controller/controller.js';

jest.mock('../models/questions');
jest.mock('../utils/customeResponse');

describe('getQuestionByID', () => {
  let req, res;

  beforeEach(() => {
    req = { query: {} };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  });

  test('testFetchQuestionByIDSuccess', async () => {
    req.query.id = 'validId';
    const mockQuestion = { id: 'validId', text: 'Sample question' };
    Questions.findById.mockResolvedValue(mockQuestion);

    await controller.getQuestionByID(req, res);

    expect(Questions.findById).toHaveBeenCalledWith('validId');
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Question fetched successfully', mockQuestion);
  });

  test('testStatusCodeOnSuccess', async () => {
    req.query.id = 'validId';
    const mockQuestion = { id: 'validId', text: 'Sample question' };
    Questions.findById.mockResolvedValue(mockQuestion);

    await controller.getQuestionByID(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
        res,
        200,
        "Question fetched successfully",
        mockQuestion
    );
  });

  test('testSuccessMessageOnFetch', async () => {
    req.query.id = 'validId';
    const mockQuestion = { id: 'validId', text: 'Sample question' };
    Questions.findById.mockResolvedValue(mockQuestion);

    await controller.getQuestionByID(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Question fetched successfully', mockQuestion);
  });

  test('testMissingQuestionID', async () => {
    await controller.getQuestionByID(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 400, 'Question ID is required');
  });

});