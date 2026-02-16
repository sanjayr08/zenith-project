from rag import initialize_vector_store

if __name__ == "__main__":
    print("Starting document ingestion...")
    vectorstore = initialize_vector_store()
    if vectorstore:
        print("Ingestion complete! FAISS index updated.")
    else:
        print("Ingestion failed or no documents found.")
