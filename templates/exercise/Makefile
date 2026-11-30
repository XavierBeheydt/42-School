# Base Makefile for an exercise: copy it into the exercise folder.
#   make          build (the program if a source has a main, else the objects)
#   make run      build and run the program
#   make scratch build and run the trial main under #ifdef SCRATCH_MAIN
#   make test     build and run the unit tests in tests/*.test.cpp (doctest)
#   make clean    remove the objects; make fclean also removes the binaries
# Same flags as the moulinette: warnings as errors, ASan and UBSan.

NAME     := a.out
TEST     := tests.out
SCRATCH  := scratch.out
CXX      ?= c++
CXXFLAGS := -std=c++23 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer
ROOT     := $(shell git rev-parse --show-toplevel 2>/dev/null)

SRC      := $(wildcard *.cpp)
LPAREN   := (
# A main under #ifdef SCRATCH_MAIN does not count: look at the preprocessed source.
MAIN_SRC := $(shell for f in $(SRC); do $(CXX) -E -P -I. $$f 2>/dev/null \
              | grep -qE '(^|[^[:alnum:]_])int[[:space:]]+main[[:space:]]*[$(LPAREN)]' && echo $$f; done)
LIB_SRC  := $(filter-out $(MAIN_SRC),$(SRC))
TESTS    := $(wildcard tests/*.test.cpp)
OBJ      := $(SRC:.cpp=.o)
RM       := rm -f

all: $(if $(MAIN_SRC),$(NAME),$(LIB_SRC:.cpp=.o))

$(NAME): $(OBJ)
	$(CXX) $(CXXFLAGS) $^ -o $@

%.o: %.cpp $(wildcard *.hpp)
	$(CXX) $(CXXFLAGS) -c $< -o $@

run: $(NAME)
	./$(NAME)

scratch: $(SRC)
	$(CXX) $(CXXFLAGS) -DSCRATCH_MAIN $^ -o $(SCRATCH)
	./$(SCRATCH)

test: $(TESTS) $(LIB_SRC)
	$(CXX) $(CXXFLAGS) -DDOCTEST_CONFIG_IMPLEMENT_WITH_MAIN -isystem $(ROOT)/third_party -I. $^ -o $(TEST)
	./$(TEST)

clean:
	$(RM) $(OBJ)

fclean: clean
	$(RM) $(NAME) $(TEST) $(SCRATCH)

re: fclean all

.PHONY: all run scratch test clean fclean re
