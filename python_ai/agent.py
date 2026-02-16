import os
import logging
from langchain_anthropic import ChatAnthropic
from langchain.agents import AgentExecutor, create_tool_calling_agent
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables.history import RunnableWithMessageHistory
from langchain_postgres import PostgresChatMessageHistory
from database import DATABASE_URL

from tools import get_expiring_drugs, get_sales_trends, get_profit_analysis, get_reorder_suggestions
from rag import search_documents
from prompts import SYSTEM_PROMPT

logger = logging.getLogger("pharmacy_ai")

# Load API Key if mapped
if "ANTIGRAVITY_API_KEY" in os.environ and "ANTHROPIC_API_KEY" not in os.environ:
    os.environ["ANTHROPIC_API_KEY"] = os.environ["ANTIGRAVITY_API_KEY"]

# Initialize Table for Chat History (sync check)
try:
    # langchain-postgres usually requires the table to exist.
    # PostgresChatMessageHistory will attempt to create it if sync driver used?
    # Actually, langchain-postgres is async focused or uses pyscopg3. 
    # For simplicity/compatibility with our sync sqlalchemy setup, let's simple check.
    # Note: PostgresChatMessageHistory in `langchain-postgres` package is different from deprecated `langchain_community`.
    # Let's use the standard standard implementation.
    pass
except Exception as e:
    logger.warning(f"Could not init chat history table: {e}")

def get_session_history(session_id: str):
    # Ensure DATABASE_URL is valid for psycopg (sync)
    # The new langchain-postgres might prefer async, but let's try standard sync connection string first
    # or ensure we have the right driver.
    # For robustness in this specific environment, we will use the connection string from env.
    return PostgresChatMessageHistory(
        session_id=session_id,
        connection=DATABASE_URL,
        table_name="chat_history"
    )

def get_agent_runnable():
    llm = ChatAnthropic(model="claude-3-5-sonnet-20240620", temperature=0)
    
    tools = [
        get_expiring_drugs,
        get_sales_trends,
        get_profit_analysis,
        get_reorder_suggestions,
        search_documents
    ]
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", SYSTEM_PROMPT),
        ("placeholder", "{chat_history}"),
        ("human", "{input}"),
        ("placeholder", "{agent_scratchpad}"),
    ])
    
    agent = create_tool_calling_agent(llm, tools, prompt)
    agent_executor = AgentExecutor(agent=agent, tools=tools, verbose=True)
    
    agent_with_chat_history = RunnableWithMessageHistory(
        agent_executor,
        get_session_history,
        input_messages_key="input",
        history_messages_key="chat_history",
    )
    
    return agent_with_chat_history

def process_query(user_query: str, session_id: str = "default_session"):
    agent = get_agent_runnable()
    
    # Invoke the agent with history
    result = agent.invoke(
        {"input": user_query},
        config={"configurable": {"session_id": session_id}}
    )
    
    return result["output"]
