import os
import pyodbc
import pandas as pd

def extract_access(file_path):
    connection_string = (
        r"DRIVER={Microsoft Access Driver (*.mdb, *.accdb)};"
        rf"DBQ={os.path.abspath(file_path)};"
    )

    connection = None

    try:
        connection = pyodbc.connect(connection_string)
        service = pd.read_sql(
            "SELECT * FROM [TBLService]",
            connection
        ) 
        pelanggan = pd.read_sql(
            "SELECT * FROM [TBLPelanggan]",
            connection
        )
        detail_service = pd.read_sql(
                    "SELECT * FROM [TBLServiceItemDt]",
                    connection
        )
        item = pd.read_sql(
                    "SELECT * FROM [TBLItem]",
                    connection
        )

    finally:
        if connection is not None:
            connection.close()

    return service, pelanggan, detail_service, item
