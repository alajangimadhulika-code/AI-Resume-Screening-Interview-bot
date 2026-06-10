import datetime
import logging
from pymongo import MongoClient
from backend.config import settings

logger = logging.getLogger(__name__)

# Connect to MongoDB
client = MongoClient(settings.MONGODB_URI)
db = client[settings.MONGODB_DB_NAME]

def get_next_sequence_value(sequence_name: str) -> int:
    sequence_document = db.counters.find_one_and_update(
        {"_id": sequence_name},
        {"$inc": {"sequence_value": 1}},
        upsert=True,
        return_document=True
    )
    return sequence_document["sequence_value"]

class MongoQuery:
    def __init__(self, db_client, model):
        self.db_client = db_client
        self.model = model
        self.collection = db_client[model.__tablename__]
        self.filters = {}
        self.sort_field = None
        self.sort_desc = False

    def filter(self, *args, **kwargs):
        for arg in args:
            if isinstance(arg, tuple) and len(arg) == 2:
                k, v = arg
                if k in self.filters:
                    if isinstance(self.filters[k], dict) and isinstance(v, dict):
                        self.filters[k].update(v)
                    else:
                        self.filters[k] = v
                else:
                    self.filters[k] = v
        for k, v in kwargs.items():
            self.filters[k] = v
        return self

    def order_by(self, sort_expr):
        if isinstance(sort_expr, tuple):
            self.sort_field, direction = sort_expr
            self.sort_desc = (direction == -1)
        else:
            self.sort_field = sort_expr
            self.sort_desc = False
        return self

    def first(self):
        cursor = self.collection.find(self.filters)
        if self.sort_field:
            cursor = cursor.sort(self.sort_field, -1 if self.sort_desc else 1)
        try:
            doc = next(cursor)
            return self.model(**doc)
        except StopIteration:
            return None

    def all(self):
        cursor = self.collection.find(self.filters)
        if self.sort_field:
            cursor = cursor.sort(self.sort_field, -1 if self.sort_desc else 1)
        results = []
        for doc in cursor:
            results.append(self.model(**doc))
        return results

    def count(self):
        return self.collection.count_documents(self.filters)

    def delete(self):
        self.collection.delete_many(self.filters)

class MongoSession:
    def __init__(self, db_client):
        self.db = db_client
        self._to_add = []

    def add(self, obj):
        self._to_add.append(obj)

    def commit(self):
        for obj in self._to_add:
            collection_name = obj.__tablename__
            if not getattr(obj, "id", None):
                obj.id = get_next_sequence_value(collection_name)
            doc = obj.to_dict()
            self.db[collection_name].replace_one({"id": obj.id}, doc, upsert=True)
        self._to_add = []

    def refresh(self, obj):
        # The object is updated in memory with its id when sequence number is generated,
        # so there's no additional action needed for local memory sync.
        pass

    def rollback(self):
        self._to_add = []

    def delete(self, obj):
        collection_name = obj.__tablename__
        if getattr(obj, "id", None):
            self.db[collection_name].delete_one({"id": obj.id})

    def query(self, model):
        return MongoQuery(self.db, model)

def get_db():
    session = MongoSession(db)
    try:
        yield session
    finally:
        pass

# SQLAlchemy Mock declarations to make models.py imports and column definition syntax compatible
class MongoField:
    def __init__(self, *args, **kwargs):
        self.name = None
        self.default = kwargs.get("default", None)

    def __get__(self, instance, owner):
        if instance is None:
            return self
        return instance.__dict__.get(self.name, self.default)

    def __set__(self, instance, value):
        instance.__dict__[self.name] = value

    def __eq__(self, other):
        return (self.name, other)
        
    def __ne__(self, other):
        return (self.name, {"$ne": other})

    def __gt__(self, other):
        return (self.name, {"$gt": other})

    def __lt__(self, other):
        return (self.name, {"$lt": other})

    def __ge__(self, other):
        return (self.name, {"$gte": other})

    def __le__(self, other):
        return (self.name, {"$lte": other})

    def in_(self, values):
        return (self.name, {"$in": values})

    def desc(self):
        return (self.name, -1)

    def asc(self):
        return (self.name, 1)

# SQLAlchemy column type & declaration mocks
Column = MongoField
def Integer(*args, **kwargs): return None
def String(*args, **kwargs): return None
def Text(*args, **kwargs): return None
def Boolean(*args, **kwargs): return None
def DateTime(*args, **kwargs): return None
def ForeignKey(*args, **kwargs): return None
def Float(*args, **kwargs): return None
def relationship(*args, **kwargs): return None

engine = None

class MetadataMock:
    def create_all(self, bind=None):
        pass

class MongoModelMetaclass(type):
    def __new__(mcs, name, bases, attrs):
        cls = super().__new__(mcs, name, bases, attrs)
        for k, v in attrs.items():
            if isinstance(v, MongoField):
                v.name = k
        return cls

class Base(metaclass=MongoModelMetaclass):
    __tablename__ = ""
    metadata = MetadataMock()

    def __init__(self, **kwargs):
        for k, v in kwargs.items():
            setattr(self, k, v)
        # Ensure default values are populated on instantiation
        for k, v in self.__class__.__dict__.items():
            if isinstance(v, MongoField):
                if k not in self.__dict__ or self.__dict__[k] is None:
                    if v.default is not None:
                        if callable(v.default):
                            self.__dict__[k] = v.default()
                        else:
                            self.__dict__[k] = v.default
                    else:
                        self.__dict__[k] = None

    def to_dict(self):
        data = {}
        for k, v in self.__class__.__dict__.items():
            if isinstance(v, MongoField):
                val = self.__dict__.get(k, None)
                data[k] = val
        return data
