import pymssql

def getConnection():
  server = "127.0.0.1"
  user = "test_user"
  password = "YourPassword123!"
  conn = pymssql.connect(server, user, password, "shoeStore2")
  return conn