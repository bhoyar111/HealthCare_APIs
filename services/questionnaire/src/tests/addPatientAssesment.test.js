import { jest } from '@jest/globals';
import PatientQuestionnaire from '../models/patientQuestionnaire.js';
import controller from '../controller/controller.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/patientQuestionnaire.js');
jest.mock('../utils/customeResponse.js');

describe('addPatientAssessments', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {
        patientId: '123',
        assessments: [{ questionId: 'q1', answer: 'a1' }],
        questionFor: 'general',
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  test('test_addPatientAssessments_success', async () => {
    const saveMock = jest.fn().mockResolvedValue('savedRecord');
    PatientQuestionnaire.mockImplementation(() => ({
      save: saveMock,
    }));

    await controller.addPatientAssessments(req, res);

    expect(saveMock).toHaveBeenCalled();
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Record added successfully.', 'savedRecord');
  });

  test('test_addPatientAssessments_successMessage', async () => {
    const saveMock = jest.fn().mockResolvedValue('savedRecord');
    PatientQuestionnaire.mockImplementation(() => ({
      save: saveMock,
    }));

    await controller.addPatientAssessments(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Record added successfully.', 'savedRecord');
  });

  test('test_addPatientAssessments_validInputStructure', async () => {
    const saveMock = jest.fn().mockResolvedValue('savedRecord');
    PatientQuestionnaire.mockImplementation(() => ({
      save: saveMock,
    }));

    await controller.addPatientAssessments(req, res);

    expect(PatientQuestionnaire).toHaveBeenCalledWith({
      patientId: '123',
      assessments: [{ questionId: 'q1', answer: 'a1' }],
      questionFor: 'general',
    });
  });

  test('test_addPatientAssessments_missingPatientId', async () => {
    req.body.patientId = undefined;

    await controller.addPatientAssessments(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 400, 'patientId is required');
  });

  test('test_addPatientAssessments_databaseSaveFailure', async () => {
    const saveMock = jest.fn().mockRejectedValue(new Error('DB Error'));
    PatientQuestionnaire.mockImplementation(() => ({
      save: saveMock,
    }));

    await controller.addPatientAssessments(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, 'Internal server error', expect.any(Error));
  });
});