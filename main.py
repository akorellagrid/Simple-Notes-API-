import time

from fastapi import Depends, FastAPI, HTTPException, Response, status
from sqlalchemy.orm import Session

from database import engine, get_db
from database_models import Base, NoteModel
from models import Note, NoteCreate, NoteUpdate

app = FastAPI(title="Simple Notes API with Postgres")


@app.on_event("startup")
def on_startup() -> None:
    # Wait briefly for Postgres to be ready, then create tables.
    max_attempts = 5
    delay = 1.0
    for attempt in range(max_attempts):
        try:
            Base.metadata.create_all(bind=engine)
            break
        except Exception:
            if attempt == max_attempts - 1:
                raise
            time.sleep(delay)


@app.get("/")
async def root():
    return {"message": "Simple Notes API backed by Postgres"}


@app.get("/notes", response_model=list[Note])
async def list_notes(db: Session = Depends(get_db)):
    notes = db.query(NoteModel).order_by(NoteModel.id).all()
    return [Note.model_validate(n) for n in notes]


@app.post("/notes", response_model=Note, status_code=status.HTTP_201_CREATED)
async def create_note(payload: NoteCreate, db: Session = Depends(get_db)):
    note = NoteModel(title=payload.title, content=payload.content)
    db.add(note)
    db.commit()
    db.refresh(note)
    return Note.model_validate(note)


@app.get("/notes/{note_id}", response_model=Note)
async def get_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(NoteModel).filter(NoteModel.id == note_id).first()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")
    return Note.model_validate(note)


@app.put("/notes/{note_id}", response_model=Note)
async def replace_note(note_id: int, payload: NoteCreate, db: Session = Depends(get_db)):
    note = db.query(NoteModel).filter(NoteModel.id == note_id).first()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    note.title = payload.title
    note.content = payload.content
    db.commit()
    db.refresh(note)
    return Note.model_validate(note)


@app.patch("/notes/{note_id}", response_model=Note)
async def update_note(note_id: int, payload: NoteUpdate, db: Session = Depends(get_db)):
    if payload.title is None and payload.content is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one field to update",
        )

    note = db.query(NoteModel).filter(NoteModel.id == note_id).first()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    if payload.title is not None:
        note.title = payload.title
    if payload.content is not None:
        note.content = payload.content

    db.commit()
    db.refresh(note)
    return Note.model_validate(note)


@app.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(NoteModel).filter(NoteModel.id == note_id).first()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    db.delete(note)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)