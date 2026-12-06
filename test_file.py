from fastapi import APIRouter, Depends, HTTPException
from pydantic import ValidationError

from models.exam_answer import (
    SocietyAnswer,
    RussianAnswer,
    EnglishAnswer,
    MathProfileAnswer,
    MathBasicAnswer,
    PhysicsAnswer,
    ChemistryAnswer,
    BiologyAnswer,
    HistoryAnswer,
    GeographyAnswer,
    InformaticsAnswer,
    LiteratureAnswer,
    GermanAnswer,
    FrenchAnswer,
    SpanishAnswer,
    ChineseAnswer,
)

from schemas.exam import ExamCreate

from schemas.exam_answer import (
    SocietyAnswerCreate,
    RussianAnswerCreate,
    EnglishAnswerCreate,
    MathProfileAnswerCreate,
    MathBasicAnswerCreate,
    PhysicsAnswerCreate,
    ChemistryAnswerCreate,
    BiologyAnswerCreate,
    HistoryAnswerCreate,
    GeographyAnswerCreate,
    InformaticsAnswerCreate,
    LiteratureAnswerCreate,
    GermanAnswerCreate,
    FrenchAnswerCreate,
    SpanishAnswerCreate,
    ChineseAnswerCreate,
)
from database import SessionLocal
from dependencies import get_current_user
from models.exam import Exam
from models.subject import Subject
from models.user_subjects import UserSubject
from models.user import User
from services.scoring import SCORE_TABLES
from routers.exams import ANSWER_MODELS, get_full_exam


ans = get_full_exam(1, "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZXhwIjoxNzk2NTU1Mzg0fQ.2iiDDNbxYXZR4Hi4vjfy7ZXNwSpiJdz1Ppu9OrnX5VI")
