
from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from . import crud, models, schemas, auth
from .database import engine, Base, get_db

app = FastAPI(title="E-commerce API", version="1.0.0")

# Create tables
Base.metadata.create_all(bind=engine)

@app.post("/users/", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_username(db, username=user.username)
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    return crud.create_user(db=db, user=user)

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: schemas.TokenData = Depends(), db: Session = Depends(get_db)):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: schemas.User = Depends(auth.get_current_user)):
    return current_user

@app.get("/products/", response_model=List[schemas.Product])
def read_products(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    products = crud.get_products(db, skip=skip, limit=limit)
    return products

@app.get("/products/{product_id}", response_model=schemas.Product)
def read_product(product_id: int, db: Session = Depends(get_db)):
    product = crud.get_product(db, product_id=product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.post("/products/", response_model=schemas.Product)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db)):
    return crud.create_product(db=db, product=product)

@app.put("/products/{product_id}", response_model=schemas.Product)
def update_product(product_id: int, product: schemas.ProductCreate, db: Session = Depends(get_db)):
    updated_product = crud.update_product(db, product_id, product)
    if updated_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return updated_product

@app.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    deleted = crud.delete_product(db, product_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

@app.get("/cart/")
def read_cart(current_user: schemas.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    cart_items = crud.get_cart_items(db, user_id=current_user.id)
    return cart_items

@app.post("/cart/")
def add_to_cart(item: schemas.CartItemBase, current_user: schemas.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.add_to_cart(db, item=item, user_id=current_user.id)

@app.delete("/cart/{item_id}")
def remove_from_cart(item_id: int, current_user: schemas.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    success = crud.remove_from_cart(db, item_id=item_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return {"message": "Item removed from cart"}

@app.post("/checkout/")
def checkout(current_user: schemas.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    order = crud.checkout(db, user_id=current_user.id)
    if order is None:
        raise HTTPException(status_code=400, detail="Cart is empty")
    return order

@app.get("/orders/")
def read_orders(current_user: schemas.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    orders = crud.get_user_orders(db, user_id=current_user.id)
    return orders
