import os
import shutil
from typing import List
from langchain_community.document_loaders import TextLoader, PyPDFLoader, DirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain.tools import tool

# Configuration
DOCS_DIR = "documents"
VECTOR_STORE_DIR = "faiss_index"

# Initialize Embeddings (User Local, Free)
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

def initialize_vector_store():
    """
    Ingests documents from 'documents/' folder and builds/updates the FAISS index.
    """
    if not os.path.exists(DOCS_DIR):
        os.makedirs(DOCS_DIR)
        # Create a dummy file if empty to avoid errors
        with open(os.path.join(DOCS_DIR, "sample_policy.txt"), "w") as f:
            f.write("Pharmacy standard operating procedure: Always follow FEFO (First Expire First Out).")

    documents = []
    
    # Load Text Files
    txt_loader = DirectoryLoader(DOCS_DIR, glob="**/*.txt", loader_cls=TextLoader)
    documents.extend(txt_loader.load())
    
    # Load PDF Files
    pdf_loader = DirectoryLoader(DOCS_DIR, glob="**/*.pdf", loader_cls=PyPDFLoader)
    documents.extend(pdf_loader.load())
    
    if not documents:
        print("No documents found in documents/")
        return None

    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    splits = text_splitter.split_documents(documents)

    vectorstore = FAISS.from_documents(documents=splits, embedding=embeddings)
    vectorstore.save_local(VECTOR_STORE_DIR)
    print(f"Vector store saved to {VECTOR_STORE_DIR}")
    return vectorstore

def get_vector_store():
    """
    Loads the existing vector store.
    """
    if os.path.exists(VECTOR_STORE_DIR):
        return FAISS.load_local(VECTOR_STORE_DIR, embeddings, allow_dangerous_deserialization=True)
    else:
        return initialize_vector_store()

@tool
def search_documents(query: str) -> str:
    """
    Search the internal pharmacy documents (policies, manuals, guidelines) for information.
    Use this when the user asks about rules, standard procedures, or general knowledge stored in files.
    """
    try:
        vectorstore = get_vector_store()
        if not vectorstore:
            return "No documents available to search."
            
        results = vectorstore.similarity_search(query, k=3)
        return "\n\n".join([doc.page_content for doc in results])
    except Exception as e:
        return f"Error searching documents: {str(e)}"

# Initialize on module load (or call explicitly)
if not os.path.exists(VECTOR_STORE_DIR):
    initialize_vector_store()
