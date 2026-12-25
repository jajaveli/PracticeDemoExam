from passlib.context import CryptContext
from db import getConnection


cont = CryptContext(schemes=["bcrypt"], deprecated="auto")


conn = getConnection()
try:
    cursor = conn.cursor(as_dict=True)
    cursor.execute("select * from users")
    users = cursor.fetchall()



    for user in users:
        raw_pass = user["pass"]


        hashed_pass = cont.hash(raw_pass)
        cursor.execute(f"update users set pass = %s where id = %s", (hashed_pass, user["id"]))
        conn.commit()
finally:
    conn.close()